// The link to WhatsApp, as a linked device (like WhatsApp Web). It uses Baileys, which
// speaks WhatsApp's own protocol, so there's no browser to run. You don't need to touch this file.
import { rmSync } from 'node:fs'
import { join } from 'node:path'
import {
  DisconnectReason,
  downloadMediaMessage,
  isJidBroadcast,
  isJidGroup,
  isJidNewsletter,
  isLidUser,
  jidNormalizedUser,
  makeWASocket,
  normalizeMessageContent,
  proto,
  useSqliteAuthState,
} from 'baileys'
import {
  deleteMessage,
  editMessage,
  mergeIds,
  rawMessage,
  saveMessage,
  saveName,
  setOwner,
} from './store.js'

const MEDIA = {
  imageMessage: 'image',
  videoMessage: 'video',
  audioMessage: 'audio',
  documentMessage: 'document',
  stickerMessage: 'sticker',
}

// Baileys logs message contents when asked to, so keep it quiet.
const quiet = () => {}
const logger = {
  level: 'silent',
  child: () => logger,
  trace: quiet,
  debug: quiet,
  info: quiet,
  warn: quiet,
  error: quiet,
}

// The keys that keep this phone linked. Anyone who has them can read your WhatsApp.
const KEYS = join(process.env.DATA_DIR ?? '.', 'link.db')
const openKeys = () => useSqliteAuthState({ dbPath: KEYS, driver: 'node:sqlite' })

let keys = await openKeys()
let sock = null
let retry = null
let failures = 0
/** off: not linked. connecting. scan: waiting for the QR code to be scanned. linked. */
export const link = { state: 'off', qr: null }

// Saves one batch at a time, in order, so an edit never overtakes the message it changes.
let queue = Promise.resolve()
const inOrder = (work) => (batch) => {
  queue = queue
    .then(() => work(batch))
    .catch((err) => console.error(`Couldn't save from WhatsApp: ${err.message}`))
}

/** Connects, unless it already is. Without a link yet, WhatsApp answers with a QR code. */
export function connect() {
  if (sock || retry) return
  link.state = 'connecting'
  sock = makeWASocket({
    auth: keys.state,
    logger,
    markOnlineOnConnect: false, // or your main phone stops getting notifications
    syncFullHistory: false,
    shouldIgnoreJid: ignored,
    getMessage: async (key) => {
      const raw = rawMessage(key.id, await person(key.remoteJid, key.remoteJidAlt))
      return raw && proto.WebMessageInfo.decode(raw).message
    },
  })
  sock.ev.on('creds.update', keys.saveCreds)
  sock.ev.on('connection.update', onConnection)

  sock.ev.on('messaging-history.set', inOrder(saveHistory))
  sock.ev.on(
    'messages.upsert',
    inOrder(({ messages }) => saveAll(messages)),
  )
  sock.ev.on('messages.update', inOrder(saveChanges))
  sock.ev.on('contacts.upsert', inOrder(saveContacts))
  sock.ev.on('contacts.update', inOrder(saveContacts))
  sock.ev.on('groups.upsert', inOrder(saveGroups))
  sock.ev.on('groups.update', inOrder(saveGroups))
  sock.ev.on(
    'lid-mapping.update',
    inOrder(({ lid, pn }) => mergeIds(jidNormalizedUser(lid), jidNormalizedUser(pn))),
  )
}

async function onConnection({ connection, lastDisconnect, qr }) {
  if (qr) {
    link.state = 'scan'
    link.qr = qr
  }
  if (connection === 'open') {
    failures = 0
    link.state = 'linked'
    link.qr = null
    setOwner(jidNormalizedUser(sock.user.id))
    console.log('Linked to WhatsApp.')
    const groups = await sock.groupFetchAllParticipating().catch(() => ({}))
    saveGroups(Object.values(groups))
  }
  if (connection === 'close') {
    sock = null
    link.state = 'off'
    link.qr = null
    const code = lastDisconnect?.error?.output?.statusCode
    if (code === DisconnectReason.loggedOut) {
      console.log("WhatsApp unlinked this phone. Open the app's page to link it again.")
      keys.close()
      for (const end of ['', '-wal', '-shm']) rmSync(KEYS + end, { force: true })
      keys = await openKeys()
    } else if (linked()) {
      // Right after a scan, WhatsApp asks for a fresh connection. During a deploy the old
      // release loses its connection to the new one, so it waits before trying again.
      const wait =
        code === DisconnectReason.restartRequired
          ? 0
          : code === DisconnectReason.connectionReplaced
            ? 30_000
            : Math.min(1000 * 2 ** failures++, 60_000)
      if (wait)
        console.log(`Lost WhatsApp (${code ?? 'no code'}). Trying again in ${wait / 1000} s.`)
      link.state = 'connecting'
      retry = setTimeout(() => {
        retry = null
        connect()
      }, wait)
    }
    // Otherwise nobody scanned the code in time. The page asks for a new one.
  }
}

/** True once someone has scanned the code, even while the connection is down. */
export const linked = () => Boolean(keys.state.creds.me)

// ---- Sending and downloading ----

/** A phone number or a chat ID, as WhatsApp's ID. */
export function toJid(who) {
  const text = String(who ?? '').trim()
  if (text.includes('@')) return text
  const digits = text.replace(/\D/g, '')
  if (!digits) throw new Error('Give a phone number with its country code, or a chat ID.')
  return `${digits}@s.whatsapp.net`
}

function ready() {
  if (link.state === 'linked') return sock
  throw new Error(
    linked()
      ? 'WhatsApp is reconnecting. Try again in a minute.'
      : "WhatsApp isn't linked yet. Open this app on the phone's Wi-Fi address and scan the code.",
  )
}

export async function send(to, content) {
  const wa = ready()
  let jid = toJid(to)
  if (jid.endsWith('@s.whatsapp.net')) {
    const [found] = (await wa.onWhatsApp(jid)) ?? []
    if (!found?.exists) throw new Error(`${to} isn't on WhatsApp. Check the country code.`)
    jid = found.jid
  }
  await wa.sendMessage(jid, content)
}

/** A message's photo, voice note or file: { data, type, name }. */
export async function download(id, chat, maxBytes) {
  const raw = rawMessage(id, chat)
  if (!raw) throw new Error("There's no message with that ID in that chat.")
  const message = proto.WebMessageInfo.decode(raw)
  const { file } = read(message.message)
  if (!file) throw new Error('That message has no file.')
  if (Number(file.fileLength ?? 0) > maxBytes)
    throw new Error(`That file is over ${maxBytes / 1024 / 1024} MB, too big to hand over.`)
  const wa = ready()
  const data = await downloadMediaMessage(
    message,
    'buffer',
    {},
    { logger, reuploadRequest: wa.updateMediaMessage },
  )
  return {
    data,
    type: file.mimetype?.split(';')[0] ?? 'application/octet-stream',
    name: file.fileName,
  }
}

// ---- Saving what arrives ----

/** Status posts and channels aren't chats. */
function ignored(jid) {
  return Boolean(isJidBroadcast(jid) || isJidNewsletter(jid))
}

/** WhatsApp hides some numbers behind an ID ending in @lid. Uses the number when it's known. */
async function person(jid, alt) {
  if (!isLidUser(jid)) return jidNormalizedUser(jid)
  const number = isLidUser(alt) ? null : alt
  const known = number || (await sock?.signalRepository.lidMapping.getPNForLID(jid))
  return jidNormalizedUser(known || jid)
}

/** The text and the file in a message, whatever it's wrapped in. */
function read(message) {
  const content = normalizeMessageContent(message) ?? {}
  const kind = Object.keys(MEDIA).find((k) => content[k])
  const file = kind && content[kind]
  return {
    text: content.conversation || content.extendedTextMessage?.text || file?.caption || '',
    media: kind ? MEDIA[kind] : null,
    file,
  }
}

async function saveHistory({ chats, contacts, messages }) {
  for (const c of chats) saveName(await person(c.id, c.pnJid), { saved: c.name })
  await saveContacts(contacts)
  await saveAll(messages)
  if (messages.length) console.log(`Saved ${messages.length} older messages.`)
}

/** One message in a shape we don't know mustn't stop the rest. */
async function saveAll(messages) {
  for (const m of messages)
    await save(m).catch((err) => console.error(`Couldn't save a message: ${err.message}`))
}

/** Messages people edited, or deleted for everyone. */
async function saveChanges(updates) {
  for (const { key, update } of updates) {
    const chat = await person(key.remoteJid, key.remoteJidAlt)
    if (update.message === null) deleteMessage(key.id, chat)
    else if (update.message) editMessage(key.id, chat, read(update.message).text)
  }
}

async function save(m) {
  const { key } = m
  if (!key?.id || !key.remoteJid || ignored(key.remoteJid)) return
  const chat = await person(key.remoteJid, key.remoteJidAlt)
  const me = jidNormalizedUser(keys.state.creds.me?.id)
  const author = key.participant || m.participant
  const sender = key.fromMe ? me : author ? await person(author, key.participantAlt) : chat
  if (!key.fromMe) saveName(sender, { push: m.pushName })
  const { text, media, file } = read(m.message)
  if (!text && !media) return // reactions, calls, "you joined" and so on
  saveMessage({
    id: key.id,
    chat,
    sender,
    fromMe: key.fromMe,
    text: [file?.fileName, text].filter(Boolean).join(': '),
    media,
    at: Number(String(m.messageTimestamp ?? 0)) * 1000,
    raw: proto.WebMessageInfo.encode(m).finish(),
  })
}

async function saveContacts(contacts) {
  for (const c of contacts)
    if (c.id)
      saveName(await person(c.id, c.phoneNumber), {
        saved: c.name,
        push: c.notify ?? c.verifiedName,
      })
}

function saveGroups(groups) {
  for (const g of groups) if (isJidGroup(g.id)) saveName(g.id, { saved: g.subject })
}

// Linked before? Reconnect now. If not, the page starts it when someone opens it.
if (linked()) connect()
