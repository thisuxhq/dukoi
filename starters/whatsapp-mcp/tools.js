// What your AI assistant can do with WhatsApp. Make it yours: add a tool to this list, or
// delete one. Without send_message and send_file, your assistant can only read.
// Each one has a name, a description the assistant reads, the input it takes
// (JSON Schema) and run(), which returns the text the assistant sees.
import {
  around,
  chatsWith,
  findChats,
  findMessages,
  findPeople,
  getChat,
  lastWith,
} from './store.js'
import { download, send, toJid } from './whatsapp.js'

const MB = 1024 * 1024
const MAX_SEND = 16 * MB
const MAX_DOWNLOAD = 4 * MB

// Assistants use these to decide when to ask you first.
const READS = { readOnlyHint: true, openWorldHint: false }
const SENDS = { readOnlyHint: false, destructiveHint: true, openWorldHint: true }

const text = (description) => ({ type: 'string', description })
const number = (description) => ({ type: 'integer', minimum: 0, description })
const input = (properties, required = []) => ({ type: 'object', properties, required })

const CHAT = 'Chat ID, like 15551234567@s.whatsapp.net or a group ID ending in @g.us'
const WHO = 'Phone number with country code, or a chat ID. Groups need the chat ID.'
const paging = {
  limit: number('How many to return (default 20, at most 100)'),
  page: number('Page number, from 0'),
}

const size = (limit = 20) => Math.min(Math.max(Number(limit) || 20, 1), 100)
const from = (page, limit) => Math.max(Number(page) || 0, 0) * size(limit)
const few = (n, otherwise) => Math.min(Math.max(Number(n ?? otherwise) || 0, 0), 50)

export const tools = [
  {
    name: 'search_contacts',
    description: 'Find people by name or phone number.',
    annotations: READS,
    inputSchema: input({ query: text('Part of a name or number') }, ['query']),
    run: ({ query }) =>
      lines(
        findPeople(query).map((p) => `${p.name} (${p.jid})`),
        'No one matches.',
      ),
  },
  {
    name: 'list_messages',
    description:
      'Search messages, newest first, by text, time, sender or chat. Each match can come with the messages around it.',
    annotations: READS,
    inputSchema: input({
      query: text('Text to look for'),
      after: text('Only messages after this ISO 8601 date or time'),
      before: text('Only messages before this ISO 8601 date or time'),
      sender_phone_number: text('Only messages from this number, with country code'),
      chat_jid: text(CHAT),
      ...paging,
      context_before: number('Messages to show before each match (default 0)'),
      context_after: number('Messages to show after each match (default 0)'),
    }),
    run: (a) => {
      const found = findMessages({
        query: a.query || undefined,
        after: time(a.after),
        before: time(a.before),
        sender: a.sender_phone_number ? toJid(a.sender_phone_number) : undefined,
        chat: a.chat_jid || undefined,
        limit: size(a.limit),
        offset: from(a.page, a.limit),
      })
      const before = few(a.context_before, 0)
      const after = few(a.context_after, 0)
      if (!before && !after) return lines(found.map(line), 'No messages match.')
      return found.length
        ? found.map((m) => lines(around(m.id, m.chat, before, after).map(line))).join('\n\n')
        : 'No messages match.'
    },
  },
  {
    name: 'get_message_context',
    description: 'Show a message with the ones before and after it.',
    annotations: READS,
    inputSchema: input(
      {
        message_id: text('The message ID'),
        before: number('Messages before it (default 5)'),
        after: number('Messages after it (default 5)'),
      },
      ['message_id'],
    ),
    run: (a) =>
      lines(
        around(a.message_id, undefined, few(a.before, 5), few(a.after, 5)).map(line),
        "There's no message with that ID.",
      ),
  },
  {
    name: 'list_chats',
    description: 'List chats and groups with their last message.',
    annotations: READS,
    inputSchema: input({
      query: text('Part of a name or number'),
      sort_by: {
        type: 'string',
        enum: ['last_active', 'name'],
        description: 'Default last_active',
      },
      ...paging,
    }),
    run: (a) =>
      lines(
        findChats({
          query: a.query,
          sort: a.sort_by,
          limit: size(a.limit),
          offset: from(a.page, a.limit),
        }).map(chat),
        'No chats match.',
      ),
  },
  {
    name: 'get_chat',
    description: 'Show one chat and its last message, by phone number or chat ID.',
    annotations: READS,
    inputSchema: input({ chat: text(WHO) }, ['chat']),
    run: (a) =>
      lines([getChat(toJid(a.chat))].filter(Boolean).map(chat), 'No messages in that chat.'),
  },
  {
    name: 'get_contact_chats',
    description: 'List every chat a person has written in, groups included.',
    annotations: READS,
    inputSchema: input({ contact: text(WHO), ...paging }, ['contact']),
    run: (a) =>
      lines(
        chatsWith(toJid(a.contact), size(a.limit), from(a.page, a.limit)).map(chat),
        'No chats with them.',
      ),
  },
  {
    name: 'get_last_interaction',
    description: 'Show the most recent message with a person.',
    annotations: READS,
    inputSchema: input({ contact: text(WHO) }, ['contact']),
    run: (a) =>
      lines([lastWith(toJid(a.contact))].filter(Boolean).map(line), 'No messages with them.'),
  },
  {
    name: 'download_media',
    description: 'Open the photo, voice note or file in a message. Up to 4 MB.',
    annotations: READS,
    inputSchema: input({ message_id: text('The message ID'), chat_jid: text(CHAT) }, [
      'message_id',
      'chat_jid',
    ]),
    run: async (a) => {
      const { data, type, name } = await download(a.message_id, a.chat_jid, MAX_DOWNLOAD)
      if (type.startsWith('text/')) return data.toString('utf8')
      const base64 = data.toString('base64')
      if (type.startsWith('image/')) return [{ type: 'image', data: base64, mimeType: type }]
      if (type.startsWith('audio/')) return [{ type: 'audio', data: base64, mimeType: type }]
      const uri = `whatsapp://${a.message_id}/${encodeURIComponent(name ?? 'file')}`
      return [{ type: 'resource', resource: { uri, mimeType: type, blob: base64 } }]
    },
  },
  {
    name: 'send_message',
    description: "Send a WhatsApp message from the person's own account.",
    annotations: SENDS,
    inputSchema: input({ recipient: text(WHO), message: text('What to say') }, [
      'recipient',
      'message',
    ]),
    run: async (a) => {
      if (!a.message) throw new Error('The message is empty.')
      await send(a.recipient, { text: String(a.message) })
      return `Sent to ${a.recipient}.`
    },
  },
  {
    name: 'send_file',
    description:
      'Send a photo, video, voice note (Ogg Opus) or document from a public https link. Up to 16 MB.',
    annotations: SENDS,
    inputSchema: input(
      { recipient: text(WHO), url: text('An https link to the file'), caption: text('Optional') },
      ['recipient', 'url'],
    ),
    run: async (a) => {
      const { data, type, name } = await fetchFile(a.url)
      const caption = a.caption ? String(a.caption) : undefined
      if (/^image\/(jpeg|png)$/.test(type)) await send(a.recipient, { image: data, caption })
      else if (type === 'video/mp4') await send(a.recipient, { video: data, caption })
      else if (type === 'audio/ogg')
        await send(a.recipient, { audio: data, mimetype: 'audio/ogg; codecs=opus', ptt: true })
      else if (type.startsWith('audio/')) await send(a.recipient, { audio: data, mimetype: type })
      else await send(a.recipient, { document: data, mimetype: type, fileName: name, caption })
      return `Sent ${name} to ${a.recipient}.`
    },
  },
]

// ---- Helpers ----

const lines = (list, otherwise = '') => list.join('\n') || otherwise

// 2026-12-19 21:04, in the phone's time zone.
const when = (ms) =>
  new Date(ms).toLocaleString('sv-SE', { dateStyle: 'short', timeStyle: 'short' })

const numberOf = (jid) => jid.split('@')[0]

function line(m) {
  const who = m.from_me ? 'Me' : (m.sender_name ?? numberOf(m.sender))
  const where = m.chat_name ?? numberOf(m.chat)
  const file = m.media ? `[${m.media}] ` : ''
  return `[${when(m.at)}] ${who} in ${where}: ${file}${m.text} (message ${m.id}, chat ${m.chat})`
}

function chat(m) {
  const who = m.from_me ? 'Me' : (m.sender_name ?? numberOf(m.sender))
  const file = m.media ? `[${m.media}] ` : ''
  return `${m.chat_name ?? numberOf(m.chat)} (${m.chat}), last message ${when(m.at)} from ${who}: ${file}${m.text}`
}

function time(value) {
  if (!value) return undefined
  const ms = new Date(value).getTime()
  if (Number.isNaN(ms)) throw new Error(`${value} isn't a date. Use one like 2026-12-19T09:00.`)
  return ms
}

/** Downloads a file to send. Only https, at every redirect, so it can't read from the phone itself. */
async function fetchFile(address) {
  if (!URL.canParse(address)) throw new Error(`${address} isn't a link.`)
  let url = new URL(address)
  for (let hop = 0; hop < 5; hop++) {
    if (url.protocol !== 'https:') throw new Error('Use a link that starts with https://.')
    const res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(30_000) })
    const next = res.headers.get('location')
    if (res.status >= 300 && res.status < 400 && next) {
      url = new URL(next, url)
      continue
    }
    if (!res.ok) throw new Error(`That link answered ${res.status}.`)
    const chunks = []
    let bytes = 0
    for await (const chunk of res.body) {
      bytes += chunk.length
      if (bytes > MAX_SEND) throw new Error('That file is over 16 MB.')
      chunks.push(chunk)
    }
    return {
      data: Buffer.concat(chunks),
      type: (res.headers.get('content-type') ?? 'application/octet-stream').split(';')[0].trim(),
      name: decodeURIComponent(url.pathname.split('/').pop() || 'file'),
    }
  }
  throw new Error('That link redirects too many times.')
}
