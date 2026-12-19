// Your messages and contacts, in SQLite on the phone. You don't need to touch this file.
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

// Dukoi sets DATA_DIR to a folder that survives deploys and rollbacks.
const db = new DatabaseSync(join(process.env.DATA_DIR ?? '.', 'messages.db'))
// saved is the name in your address book; push is the one people give themselves.
// raw is WhatsApp's own copy of a message, needed to download its photo or file later.
db.exec(`PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
CREATE TABLE IF NOT EXISTS names (
  jid TEXT PRIMARY KEY,
  saved TEXT,
  push TEXT
);
CREATE TABLE IF NOT EXISTS messages (
  id TEXT NOT NULL,
  chat TEXT NOT NULL,
  sender TEXT NOT NULL,
  from_me INTEGER NOT NULL,
  text TEXT NOT NULL,
  media TEXT,
  at INTEGER NOT NULL,
  raw BLOB NOT NULL,
  PRIMARY KEY (id, chat)
);
CREATE INDEX IF NOT EXISTS messages_by_chat ON messages (chat, at);
CREATE INDEX IF NOT EXISTS messages_by_time ON messages (at);
CREATE TABLE IF NOT EXISTS owner (jid TEXT PRIMARY KEY)`)

const SELECT = `SELECT m.id, m.chat, m.sender, m.from_me, m.text, m.media, m.at,
  COALESCE(c.saved, c.push) AS chat_name, COALESCE(s.saved, s.push) AS sender_name
  FROM messages m LEFT JOIN names c ON c.jid = m.chat LEFT JOIN names s ON s.jid = m.sender`

// The newest message of each chat stands for the chat.
const NEWEST = `m.rowid = (SELECT rowid FROM messages WHERE chat = m.chat ORDER BY at DESC, rowid DESC LIMIT 1)`

/** Text for LIKE that matches anywhere, with % and _ meaning themselves. */
const like = (text) => `%${String(text).replace(/[\\%_]/g, '\\$&')}%`

// ---- Saving ----

export function saveMessage(m) {
  db.prepare(
    'INSERT OR REPLACE INTO messages (id, chat, sender, from_me, text, media, at, raw) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  ).run(m.id, m.chat, m.sender, m.fromMe ? 1 : 0, m.text, m.media, m.at, m.raw)
}

export function editMessage(id, chat, text) {
  db.prepare('UPDATE messages SET text = ? WHERE id = ? AND chat = ?').run(text, id, chat)
}

export function deleteMessage(id, chat) {
  db.prepare('DELETE FROM messages WHERE id = ? AND chat = ?').run(id, chat)
}

export function saveName(jid, { saved, push }) {
  if (!jid || (!saved && !push)) return
  db.prepare(
    `INSERT INTO names (jid, saved, push) VALUES (?, ?, ?) ON CONFLICT (jid) DO UPDATE
     SET saved = COALESCE(excluded.saved, saved), push = COALESCE(excluded.push, push)`,
  ).run(jid, saved || null, push || null)
}

/** WhatsApp sometimes tells us who a hidden ID (@lid) is only later. Moves its messages over. */
export function mergeIds(from, to) {
  db.prepare('UPDATE OR REPLACE messages SET chat = ? WHERE chat = ?').run(to, from)
  db.prepare('UPDATE messages SET sender = ? WHERE sender = ?').run(to, from)
  const name = db.prepare('SELECT saved, push FROM names WHERE jid = ?').get(from)
  if (name) saveName(to, name)
  db.prepare('DELETE FROM names WHERE jid = ?').run(from)
}

/** Remembers whose messages these are. Linking another account starts empty. */
export function setOwner(jid) {
  const owner = db.prepare('SELECT jid FROM owner').get()
  if (owner?.jid === jid) return
  if (owner) db.exec('DELETE FROM messages; DELETE FROM names; DELETE FROM owner')
  db.prepare('INSERT INTO owner (jid) VALUES (?)').run(jid)
}

// ---- Reading ----

export function findMessages({ after, before, sender, chat, query, limit, offset }) {
  const where = []
  const values = []
  const add = (sql, value) => {
    if (value === undefined) return
    where.push(sql)
    values.push(value)
  }
  add('m.at > ?', after)
  add('m.at < ?', before)
  add('m.sender = ?', sender)
  add('m.chat = ?', chat)
  add("m.text LIKE ? ESCAPE '\\'", query && like(query))
  return db
    .prepare(
      `${SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY m.at DESC, m.rowid DESC LIMIT ? OFFSET ?`,
    )
    .all(...values, limit, offset)
}

/** A message with the ones around it in its chat, oldest first. */
export function around(id, chat, before, after) {
  const target = db
    .prepare(`${SELECT} WHERE m.id = ? AND (? IS NULL OR m.chat = ?)`)
    .get(id, chat ?? null, chat ?? null)
  if (!target) return []
  const near = (sign, order, limit) =>
    db
      .prepare(
        `${SELECT} WHERE m.chat = ? AND m.at ${sign} ? AND m.id != ? ORDER BY m.at ${order}, m.rowid ${order} LIMIT ?`,
      )
      .all(target.chat, target.at, target.id, limit)
  return [...near('<', 'DESC', before).reverse(), target, ...near('>=', 'ASC', after)]
}

export function findChats({ query, sort, limit, offset }) {
  const order = sort === 'name' ? 'chat_name IS NULL, chat_name COLLATE NOCASE' : 'm.at DESC'
  const pattern = like(query ?? '')
  return db
    .prepare(
      `${SELECT} WHERE ${NEWEST} AND (COALESCE(c.saved, c.push, '') LIKE ? ESCAPE '\\' OR m.chat LIKE ? ESCAPE '\\')
       ORDER BY ${order} LIMIT ? OFFSET ?`,
    )
    .all(pattern, pattern, limit, offset)
}

export const getChat = (jid) => db.prepare(`${SELECT} WHERE ${NEWEST} AND m.chat = ?`).get(jid)

/** Every chat someone has written in, groups included. */
export const chatsWith = (jid, limit, offset) =>
  db
    .prepare(
      `${SELECT} WHERE ${NEWEST} AND m.chat IN (SELECT chat FROM messages WHERE sender = ? OR chat = ?)
       ORDER BY m.at DESC LIMIT ? OFFSET ?`,
    )
    .all(jid, jid, limit, offset)

export const lastWith = (jid) =>
  db
    .prepare(`${SELECT} WHERE m.sender = ? OR m.chat = ? ORDER BY m.at DESC, m.rowid DESC LIMIT 1`)
    .get(jid, jid)

export function findPeople(query) {
  const pattern = like(query)
  return db
    .prepare(
      `SELECT jid, COALESCE(saved, push) AS name FROM names WHERE jid NOT LIKE '%@g.us'
       AND (saved LIKE ? ESCAPE '\\' OR push LIKE ? ESCAPE '\\' OR jid LIKE ? ESCAPE '\\')
       ORDER BY name COLLATE NOCASE LIMIT 50`,
    )
    .all(pattern, pattern, pattern)
}

export const rawMessage = (id, chat) =>
  db.prepare('SELECT raw FROM messages WHERE id = ? AND chat = ?').get(id, chat)?.raw
