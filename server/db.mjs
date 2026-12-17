import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const file = process.env.MUSEUM_DB || resolve(process.cwd(), 'data/museum.db')
mkdirSync(dirname(file), { recursive: true })

const db = new DatabaseSync(file)
db.exec('PRAGMA journal_mode = WAL')
db.exec('PRAGMA foreign_keys = ON')
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  coins INTEGER NOT NULL,
  gems INTEGER NOT NULL,
  energy INTEGER NOT NULL,
  energy_day TEXT,
  vip INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  wins INTEGER NOT NULL DEFAULT 0,
  losses INTEGER NOT NULL DEFAULT 0,
  packs INTEGER NOT NULL DEFAULT 0,
  ht_tokens INTEGER NOT NULL DEFAULT 0,
  best_pack INTEGER NOT NULL DEFAULT 0,
  best_card INTEGER NOT NULL DEFAULT 0,
  daily_claim TEXT,
  stats_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS cards (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  source TEXT,
  created_at TEXT NOT NULL,
  payload TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS cards_user ON cards(user_id, created_at);
CREATE TABLE IF NOT EXISTS battles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  status TEXT NOT NULL,
  result TEXT,
  your_score INTEGER,
  opp_score INTEGER,
  created_at TEXT NOT NULL,
  payload TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS battles_user ON battles(user_id, created_at);
CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL,
  listed INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  payload TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS scoring (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  weights TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS presets (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  weights TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS seeds (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  best_pack INTEGER NOT NULL,
  best_card INTEGER NOT NULL,
  streak INTEGER NOT NULL,
  wins INTEGER NOT NULL
);
`)

function userFrom(row) {
  if (!row) return null
  return { ...row, vip: Boolean(row.vip), stats: JSON.parse(row.stats_json || '{}') }
}

export function transaction(fn) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = fn()
    db.exec('COMMIT')
    return result
  } catch (error) {
    try { db.exec('ROLLBACK') } catch { /* already closed */ }
    throw error
  }
}

export function countUsers() {
  return db.prepare('SELECT COUNT(*) AS n FROM users').get().n
}

export function getUser(id) {
  return userFrom(db.prepare('SELECT * FROM users WHERE id = ?').get(id))
}

export function insertUser(user) {
  db.prepare(`INSERT INTO users
    (id, name, role, coins, gems, energy, energy_day, vip, streak, best_streak, wins, losses, packs, ht_tokens, best_pack, best_card, daily_claim, stats_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    user.id, user.name, user.role, user.coins, user.gems, user.energy, user.energy_day, user.vip ? 1 : 0,
    user.streak, user.best_streak, user.wins, user.losses, user.packs, user.ht_tokens, user.best_pack, user.best_card,
    user.daily_claim, JSON.stringify(user.stats || {}), user.created_at,
  )
  return getUser(user.id)
}

export function saveUser(user) {
  db.prepare(`UPDATE users SET name=?, role=?, coins=?, gems=?, energy=?, energy_day=?, vip=?, streak=?, best_streak=?, wins=?, losses=?, packs=?, ht_tokens=?, best_pack=?, best_card=?, daily_claim=?, stats_json=? WHERE id=?`).run(
    user.name, user.role, user.coins, user.gems, user.energy, user.energy_day, user.vip ? 1 : 0,
    user.streak, user.best_streak, user.wins, user.losses, user.packs, user.ht_tokens, user.best_pack, user.best_card,
    user.daily_claim, JSON.stringify(user.stats || {}), user.id,
  )
  return getUser(user.id)
}

export function leaderUsers() {
  return db.prepare('SELECT id, name, best_pack, best_card, best_streak, wins, losses, packs FROM users').all()
}

export function addCards(userId, cards, source) {
  const stmt = db.prepare('INSERT INTO cards (id, user_id, source, created_at, payload) VALUES (?, ?, ?, ?, ?)')
  const now = new Date().toISOString()
  for (const card of cards) stmt.run(card.uid, userId, source, now, JSON.stringify(card))
}

export function listCards(userId) {
  return db.prepare('SELECT id, source, created_at, payload FROM cards WHERE user_id = ? ORDER BY created_at DESC LIMIT 2000').all(userId)
    .map((row) => ({ id: row.id, source: row.source, createdAt: row.created_at, card: JSON.parse(row.payload) }))
}

export function deleteCards(ids) {
  const stmt = db.prepare('DELETE FROM cards WHERE id = ?')
  for (const id of ids) stmt.run(id)
}

export function updateCard(id, card) {
  db.prepare('UPDATE cards SET payload = ? WHERE id = ?').run(JSON.stringify(card), id)
}

export function getBattle(id) {
  const row = db.prepare('SELECT * FROM battles WHERE id = ?').get(id)
  if (!row) return null
  return { ...row, payload: JSON.parse(row.payload) }
}

export function insertBattle(battle) {
  db.prepare('INSERT INTO battles (id, user_id, status, result, your_score, opp_score, created_at, payload) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
    battle.id, battle.user_id, battle.status, battle.result, battle.your_score, battle.opp_score, battle.created_at, JSON.stringify(battle.payload),
  )
}

export function saveBattle(battle) {
  db.prepare('UPDATE battles SET status=?, result=?, your_score=?, opp_score=?, payload=? WHERE id=?').run(
    battle.status, battle.result, battle.your_score, battle.opp_score, JSON.stringify(battle.payload), battle.id,
  )
}

export function listBattles(userId) {
  return db.prepare('SELECT id, status, result, your_score, opp_score, created_at, payload FROM battles WHERE user_id = ? ORDER BY created_at DESC LIMIT 30').all(userId)
    .map((row) => ({ id: row.id, status: row.status, result: row.result, yourScore: row.your_score, oppScore: row.opp_score, createdAt: row.created_at, payload: JSON.parse(row.payload) }))
}

export function getRoomById(id) {
  const row = db.prepare('SELECT * FROM rooms WHERE id = ?').get(id)
  return roomFrom(row)
}

export function getRoomByCode(code) {
  const row = db.prepare('SELECT * FROM rooms WHERE code = ?').get(code.toUpperCase())
  return roomFrom(row)
}

export function listOpenRooms() {
  return db.prepare("SELECT * FROM rooms WHERE status = 'lobby' AND listed = 1 ORDER BY created_at DESC LIMIT 20").all().map(roomFrom)
}

function roomFrom(row) {
  if (!row) return null
  return { id: row.id, code: row.code, status: row.status, listed: Boolean(row.listed), createdAt: row.created_at, ...JSON.parse(row.payload) }
}

export function insertRoom(room) {
  const { id, code, status, listed, createdAt, ...payload } = room
  db.prepare('INSERT INTO rooms (id, code, status, listed, created_at, payload) VALUES (?, ?, ?, ?, ?, ?)').run(
    id, code, status, listed ? 1 : 0, createdAt, JSON.stringify(payload),
  )
}

export function saveRoom(room) {
  const { id, code, status, listed, createdAt, ...payload } = room
  db.prepare('UPDATE rooms SET status=?, listed=?, payload=? WHERE id=?').run(status, listed ? 1 : 0, JSON.stringify(payload), id)
}

export function deleteRoom(id) {
  db.prepare('DELETE FROM rooms WHERE id = ?').run(id)
}

export function getWeights(fallback) {
  const row = db.prepare('SELECT weights FROM scoring WHERE id = 1').get()
  return row ? JSON.parse(row.weights) : fallback
}

export function saveWeights(weights) {
  db.prepare('INSERT INTO scoring (id, weights) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET weights=excluded.weights').run(JSON.stringify(weights))
}

export function listPresets() {
  return db.prepare('SELECT id, name, weights, created_at FROM presets ORDER BY created_at DESC').all()
    .map((row) => ({ id: row.id, name: row.name, weights: JSON.parse(row.weights), createdAt: row.created_at }))
}

export function insertPreset(preset) {
  db.prepare('INSERT INTO presets (id, name, weights, created_at) VALUES (?, ?, ?, ?)').run(preset.id, preset.name, JSON.stringify(preset.weights), preset.createdAt)
}

export function getPreset(id) {
  const row = db.prepare('SELECT * FROM presets WHERE id = ?').get(id)
  if (!row) return null
  return { id: row.id, name: row.name, weights: JSON.parse(row.weights), createdAt: row.created_at }
}

export function listSeeds() {
  return db.prepare('SELECT * FROM seeds').all()
}

export function replaceSeeds(rows) {
  db.exec('DELETE FROM seeds')
  const stmt = db.prepare('INSERT INTO seeds (id, name, best_pack, best_card, streak, wins) VALUES (?, ?, ?, ?, ?, ?)')
  for (const row of rows) stmt.run(row.id, row.name, row.best_pack, row.best_card, row.streak, row.wins)
}

export function resetUser(user, fresh) {
  deleteCards(listCards(user.id).map((row) => row.id))
  db.prepare('DELETE FROM battles WHERE user_id = ?').run(user.id)
  Object.assign(user, fresh, { id: user.id, role: user.role, name: user.name, created_at: user.created_at })
  return saveUser(user)
}
