// Sign-in for assistants (OAuth 2.1 with PKCE), so Claude.ai, the Claude app, Claude Code
// and others can connect, and nobody else can call your tools. There's no password: to
// approve a connection you type a 6-digit code that this app writes to its own log, which
// only your phone and paired computers can read. Assistants only sign in over https, so
// they connect through the app's public URL (dukoi expose). You don't need to touch this file.
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const MINUTE = 60_000
const ACCESS_MINUTES = 60
const REFRESH_DAYS = 30
const SCOPE = 'mcp'
const TRIES = 5 // wrong codes before an approval page stops working
const CODES_PER_10_MINUTES = 5
const REGISTRATIONS_PER_HOUR = 30
const MAX_CLIENTS = 100
const AUTH_METHODS = ['client_secret_basic', 'client_secret_post', 'none']
const APP = process.env.DUKOI_APP ?? 'whatsapp-mcp'
const LOOPBACK = ['localhost', '127.0.0.1', '[::1]']

// Registered assistants and their tokens, kept apart from your tools' data.
const db = new DatabaseSync(join(process.env.DATA_DIR ?? '.', 'sign-in.db'))
db.exec(`CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY,
  secret_hash TEXT,
  name TEXT NOT NULL,
  redirect_uris TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS tokens (
  hash TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  client_id TEXT NOT NULL,
  grant_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL
)`)

const pending = new Map() // approval pages waiting for the code, by request ID
const codes = new Map() // authorization codes, by hash; each lasts a minute and works once
const codeTimes = []
const registrationTimes = []

const hash = (text) =>
  createHash('sha256')
    .update(String(text ?? ''))
    .digest('hex')
const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))
const secret = () => randomBytes(32).toString('base64url')

/** This app's address as the visitor sees it, through a tunnel or on Wi-Fi. */
export function origin(c) {
  const url = new URL(c.req.url)
  const proto = c.req.header('x-forwarded-proto') ?? url.protocol.slice(0, -1)
  return `${proto}://${c.req.header('host') ?? url.host}`
}

/** True where assistants can finish signing in: over https, or on this computer. */
export function secure(c) {
  const url = new URL(origin(c))
  return url.protocol === 'https:' || LOOPBACK.includes(url.hostname)
}

export function addSignIn(app) {
  app.get('/.well-known/oauth-protected-resource', resourceMetadata)
  app.get('/.well-known/oauth-protected-resource/mcp', resourceMetadata)
  app.get('/.well-known/oauth-authorization-server', serverMetadata)
  app.post('/oauth/register', register)
  app.get('/oauth/authorize', authorizeForm)
  app.post('/oauth/authorize', authorizeSubmit)
  app.post('/oauth/token', tokenEndpoint)
  app.post('/oauth/revoke', revoke)
}

/** Lets a request through only with a live access token. */
export async function requireToken(c, next) {
  const raw = c.req
    .header('authorization')
    ?.match(/^Bearer\s+(.+)$/i)?.[1]
    ?.trim()
  const token =
    raw &&
    db.prepare("SELECT expires_at FROM tokens WHERE hash = ? AND kind = 'access'").get(hash(raw))
  if (!token || token.expires_at < Date.now()) {
    const metadata = `${origin(c)}/.well-known/oauth-protected-resource`
    c.header(
      'WWW-Authenticate',
      `Bearer resource_metadata="${metadata}", scope="${SCOPE}"${raw ? ', error="invalid_token"' : ''}`,
    )
    return oauthError(c, 401, 'invalid_token', 'Sign in to use this server.')
  }
  await next()
}

// ---- Discovery ----

function resourceMetadata(c) {
  return c.json({
    resource: `${origin(c)}/mcp`,
    authorization_servers: [origin(c)],
    scopes_supported: [SCOPE],
    bearer_methods_supported: ['header'],
    resource_name: APP,
  })
}

function serverMetadata(c) {
  const o = origin(c)
  return c.json({
    issuer: o,
    authorization_endpoint: `${o}/oauth/authorize`,
    token_endpoint: `${o}/oauth/token`,
    registration_endpoint: `${o}/oauth/register`,
    revocation_endpoint: `${o}/oauth/revoke`,
    scopes_supported: [SCOPE],
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    token_endpoint_auth_methods_supported: AUTH_METHODS,
    revocation_endpoint_auth_methods_supported: AUTH_METHODS,
    code_challenge_methods_supported: ['S256'],
    authorization_response_iss_parameter_supported: true,
  })
}

// ---- Registration: an assistant introduces itself ----

async function register(c) {
  const body = await c.req.json().catch(() => null)
  const uris = body?.redirect_uris
  if (!Array.isArray(uris) || uris.length === 0 || !uris.every(allowedRedirect)) {
    return oauthError(
      c,
      400,
      'invalid_redirect_uri',
      'Redirect URIs must be https, or http on localhost.',
    )
  }
  const method = body.token_endpoint_auth_method ?? 'client_secret_basic'
  if (!AUTH_METHODS.includes(method)) {
    return oauthError(c, 400, 'invalid_client_metadata', `Use one of: ${AUTH_METHODS.join(', ')}.`)
  }
  if (!underLimit(registrationTimes, REGISTRATIONS_PER_HOUR, 60 * MINUTE)) {
    return oauthError(
      c,
      429,
      'temporarily_unavailable',
      'Too many registrations. Try again in an hour.',
    )
  }
  const id = `mcp-${randomBytes(16).toString('hex')}`
  const clientSecret = method === 'none' ? null : secret()
  const name =
    String(body.client_name ?? '')
      .replace(/\p{Cc}/gu, '')
      .trim()
      .slice(0, 100) || 'An app'
  db.prepare(
    'INSERT INTO clients (id, secret_hash, name, redirect_uris, created_at) VALUES (?, ?, ?, ?, ?)',
  ).run(id, clientSecret && hash(clientSecret), name, JSON.stringify(uris), Date.now())
  db.prepare(
    'DELETE FROM clients WHERE id NOT IN (SELECT id FROM clients ORDER BY created_at DESC LIMIT ?)',
  ).run(MAX_CLIENTS)
  return c.json(
    {
      client_id: id,
      client_id_issued_at: Math.floor(Date.now() / 1000),
      client_name: name,
      redirect_uris: uris,
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: method,
      ...(clientSecret && { client_secret: clientSecret, client_secret_expires_at: 0 }),
    },
    201,
  )
}

function allowedRedirect(uri) {
  try {
    const u = new URL(uri)
    if (u.hash) return false
    return u.protocol === 'https:' || (u.protocol === 'http:' && LOOPBACK.includes(u.hostname))
  } catch {
    return false
  }
}

function getClient(id) {
  const row = id && db.prepare('SELECT * FROM clients WHERE id = ?').get(String(id))
  return row ? { ...row, redirects: JSON.parse(row.redirect_uris) } : null
}

// ---- Approval: the person types the code from the app's log ----

function authorizeForm(c) {
  const q = c.req.query()
  const client = getClient(q.client_id)
  if (!client) {
    return page(
      c,
      400,
      "This app isn't registered here",
      'Remove the connector in your assistant and add it again.',
    )
  }
  const redirect = q.redirect_uri ?? (client.redirects.length === 1 ? client.redirects[0] : '')
  if (!client.redirects.includes(redirect)) {
    return page(
      c,
      400,
      'Unknown return address',
      "This sign-in request didn't come from the app it names.",
    )
  }
  // From here on, problems go back to the app.
  const fail = (error, description) =>
    c.redirect(
      withParams(redirect, {
        error,
        error_description: description,
        state: q.state,
        iss: origin(c),
      }),
    )
  if (q.response_type !== 'code')
    return fail('unsupported_response_type', 'Only code is supported.')
  if (q.code_challenge_method !== 'S256' || !/^[\w-]{43,128}$/.test(q.code_challenge ?? '')) {
    return fail('invalid_request', 'PKCE with S256 is required.')
  }
  // OAuth 2.1 assistants, Claude Code among them, won't fetch their tokens over plain http.
  // Say so now, before the person types a code only to see the assistant fail.
  if (!secure(c)) {
    return htmlPage(
      c,
      400,
      'Connect through the public URL',
      `<p>Your assistant can only finish signing in over https, and this address is plain http.</p>
<p>On your computer, run <code>dukoi expose ${esc(APP)}</code>, then connect your assistant to the public URL with <code>/mcp</code> on the end.</p>`,
    )
  }
  if (!underLimit(codeTimes, CODES_PER_10_MINUTES, 10 * MINUTE)) {
    return page(c, 429, 'Too many codes', 'Wait 10 minutes, then connect again.')
  }
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
  console.log(
    `Sign-in code for ${client.name}: ${code}. Type it on the page that asked. It works for 10 minutes.`,
  )
  sweep(pending)
  const id = randomBytes(16).toString('hex')
  pending.set(id, {
    client,
    redirect,
    challenge: q.code_challenge,
    state: q.state,
    codeHash: hash(code),
    tries: 0,
    expires: Date.now() + 10 * MINUTE,
  })
  return approvalPage(c, 200, id, pending.get(id))
}

async function authorizeSubmit(c) {
  const form = await c.req.parseBody()
  const id = String(form.request ?? '')
  const p = pending.get(id)
  if (!p || p.expires < Date.now()) {
    pending.delete(id)
    return page(c, 400, 'This sign-in expired', 'Go back to your assistant and connect again.')
  }
  if (form.action === 'deny') {
    pending.delete(id)
    const params = {
      error: 'access_denied',
      error_description: 'The person said no.',
      state: p.state,
      iss: origin(c),
    }
    return c.redirect(withParams(p.redirect, params))
  }
  if (!same(hash(String(form.code ?? '').replace(/\D/g, '')), p.codeHash)) {
    p.tries += 1
    if (p.tries >= TRIES) {
      pending.delete(id)
      return page(
        c,
        401,
        'Too many wrong codes',
        'Go back to your assistant and connect again to get a new code.',
      )
    }
    return approvalPage(c, 401, id, p, `That code isn't right. ${TRIES - p.tries} tries left.`)
  }
  pending.delete(id)
  console.log(`${p.client.name} is connected.`)
  sweep(codes)
  const code = secret()
  codes.set(hash(code), {
    clientId: p.client.id,
    redirect: p.redirect,
    challenge: p.challenge,
    expires: Date.now() + MINUTE,
  })
  return c.redirect(withParams(p.redirect, { code, state: p.state, iss: origin(c) }))
}

function approvalPage(c, status, id, p, error = '') {
  const back = new URL(p.redirect)
  // form-action must allow the return address, or the browser blocks the redirect after Approve.
  c.header(
    'Content-Security-Policy',
    `default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self' ${back.origin}`,
  )
  const body = `
<p><b>${esc(p.client.name)}</b> wants to use the tools on <b>${esc(APP)}</b>.
After you approve, you go back to <b>${esc(back.host)}</b>.</p>
<p>To approve, type the 6-digit code from this app's log. On your computer, run
<code>dukoi logs ${esc(APP)}</code>. On the phone, open ${esc(APP)} in Dukoi and look at its logs.</p>
${error ? `<p class="error">${esc(error)}</p>` : ''}
<form method="post">
  <input type="hidden" name="request" value="${id}">
  <input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" required autofocus>
  <br>
  <button class="primary" name="action" value="approve">Approve</button>
  <button name="action" value="deny" formnovalidate>Deny</button>
</form>`
  return c.html(layout(`Connect ${p.client.name}`, body), status)
}

const page = (c, status, title, detail) => htmlPage(c, status, title, `<p>${esc(detail)}</p>`)

function htmlPage(c, status, title, body) {
  c.header(
    'Content-Security-Policy',
    "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'",
  )
  return c.html(layout(title, body), status)
}

// ---- Tokens ----

async function tokenEndpoint(c) {
  const form = await c.req.parseBody()
  const client = authenticate(c, form)
  if (!client) return oauthError(c, 401, 'invalid_client', 'Client authentication failed.')

  if (form.grant_type === 'authorization_code') {
    const key = hash(form.code)
    const grant = codes.get(key)
    codes.delete(key)
    if (!grant || grant.expires < Date.now()) {
      return oauthError(c, 400, 'invalid_grant', 'The code is unknown, used or expired.')
    }
    const wrongRedirect = form.redirect_uri !== undefined && form.redirect_uri !== grant.redirect
    if (
      grant.clientId !== client.id ||
      wrongRedirect ||
      !verifierMatches(form.code_verifier, grant.challenge)
    ) {
      return oauthError(c, 400, 'invalid_grant', "The code doesn't match this request.")
    }
    return issue(c, client.id, randomBytes(16).toString('hex'))
  }

  if (form.grant_type === 'refresh_token') {
    const key = hash(form.refresh_token)
    const old = db.prepare("SELECT * FROM tokens WHERE hash = ? AND kind = 'refresh'").get(key)
    if (!old || old.client_id !== client.id || old.expires_at < Date.now()) {
      return oauthError(
        c,
        400,
        'invalid_grant',
        'The refresh token is unknown or expired. Connect again.',
      )
    }
    // Each refresh token works once; the answer carries a new one.
    db.prepare('DELETE FROM tokens WHERE hash = ?').run(key)
    return issue(c, client.id, old.grant_id)
  }

  return oauthError(c, 400, 'unsupported_grant_type', 'Use authorization_code or refresh_token.')
}

function issue(c, clientId, grantId) {
  const now = Date.now()
  const access = `mcp_at_${secret()}`
  const refresh = `mcp_rt_${secret()}`
  const save = db.prepare(
    'INSERT INTO tokens (hash, kind, client_id, grant_id, expires_at) VALUES (?, ?, ?, ?, ?)',
  )
  save.run(hash(access), 'access', clientId, grantId, now + ACCESS_MINUTES * MINUTE)
  save.run(hash(refresh), 'refresh', clientId, grantId, now + REFRESH_DAYS * 24 * 60 * MINUTE)
  db.prepare('DELETE FROM tokens WHERE expires_at < ?').run(now)
  return c.json({
    access_token: access,
    token_type: 'Bearer',
    expires_in: ACCESS_MINUTES * 60,
    refresh_token: refresh,
    scope: SCOPE,
  })
}

/** Revoking any token ends the whole connection it belongs to. */
async function revoke(c) {
  const form = await c.req.parseBody()
  const client = authenticate(c, form)
  if (!client) return oauthError(c, 401, 'invalid_client', 'Client authentication failed.')
  const token = db
    .prepare('SELECT client_id, grant_id FROM tokens WHERE hash = ?')
    .get(hash(form.token))
  if (token?.client_id === client.id)
    db.prepare('DELETE FROM tokens WHERE grant_id = ?').run(token.grant_id)
  return c.body(null, 200)
}

/** The client, from HTTP Basic or the form. Public clients only name themselves. */
function authenticate(c, form) {
  let id = form.client_id
  let clientSecret = form.client_secret
  const basic = c.req.header('authorization')?.match(/^Basic\s+(.+)$/i)
  if (basic) {
    const [user, ...rest] = Buffer.from(basic[1], 'base64').toString().split(':')
    try {
      id = decodeURIComponent(user)
      clientSecret = decodeURIComponent(rest.join(':'))
    } catch {
      return null
    }
  }
  const client = getClient(id)
  if (!client) return null
  if (client.secret_hash && !same(hash(clientSecret), client.secret_hash)) return null
  return client
}

// ---- Helpers ----

function verifierMatches(verifier, challenge) {
  if (typeof verifier !== 'string' || verifier.length < 43 || verifier.length > 128) return false
  return same(createHash('sha256').update(verifier).digest('base64url'), challenge)
}

function withParams(base, params) {
  const url = new URL(base)
  for (const [k, v] of Object.entries(params)) if (v) url.searchParams.set(k, v)
  return url.href
}

function oauthError(c, status, error, description) {
  return c.json({ error, error_description: description }, status)
}

/** True, and counts this one, if fewer than `max` happened in the last `ms`. */
function underLimit(times, max, ms) {
  const now = Date.now()
  while (times.length && times[0] < now - ms) times.shift()
  if (times.length >= max) return false
  times.push(now)
  return true
}

function sweep(map) {
  for (const [k, v] of map) if (v.expires < Date.now()) map.delete(k)
}

const esc = (text) => String(text ?? '').replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`)

const layout = (title, body) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
  :root { color-scheme: light dark; font-family: system-ui, sans-serif; line-height: 1.5; }
  body { margin: 0; padding: 2rem 1.25rem; }
  main { max-width: 30rem; margin: 0 auto; }
  h1 { font-size: 1.5rem; margin: 0 0 1rem; }
  code { font-size: 0.9em; padding: 0.1em 0.3em; border-radius: 4px; background: #8882; white-space: nowrap; }
  .error { color: #d92d20; font-weight: 600; }
  input { font: inherit; font-size: 1.5rem; letter-spacing: 0.3em; width: 9ch; padding: 0.4rem 0.6rem; }
  button { font: inherit; padding: 0.6rem 1.2rem; margin: 1rem 0.5rem 0 0; border-radius: 8px; border: 1px solid #8886; cursor: pointer; }
  button.primary { background: #7b3ff2; color: #fff; border-color: #7b3ff2; }
</style>
</head>
<body><main><h1>${esc(title)}</h1>${body}</main></body>
</html>`
