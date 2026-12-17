const KEY = 'museum-gallery-v1'

function blank() {
  return { sessionId: null, users: [], cards: [], battles: [], rooms: [], weights: null, presets: [], seeds: [] }
}

function read() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return blank()
    const parsed = JSON.parse(raw)
    return { ...blank(), ...parsed }
  } catch {
    return blank()
  }
}

let state = read()

function persist() {
  localStorage.setItem(KEY, JSON.stringify(state))
}

function clone(value) {
  return value == null ? value : structuredClone(value)
}

export function transaction(fn) {
  const snap = JSON.stringify(state)
  try {
    const result = fn()
    persist()
    return result
  } catch (error) {
    state = JSON.parse(snap)
    persist()
    throw error
  }
}

export function sessionId() {
  return state.sessionId
}

export function setSession(id) {
  state.sessionId = id
  persist()
}

export function countUsers() {
  return state.users.length
}

export function getUser(id) {
  const row = state.users.find((user) => user.id === id)
  return row ? clone(row) : null
}

export function insertUser(user) {
  state.users.push({
    ...clone(user),
    vip: Boolean(user.vip),
    stats: clone(user.stats || {}),
  })
  persist()
  return getUser(user.id)
}

export function saveUser(user) {
  const index = state.users.findIndex((row) => row.id === user.id)
  const next = { ...clone(user), vip: Boolean(user.vip), stats: clone(user.stats || {}) }
  if (index >= 0) state.users[index] = next
  else state.users.push(next)
  persist()
  return getUser(user.id)
}

export function leaderUsers() {
  return state.users.map((row) => ({
    id: row.id,
    name: row.name,
    best_pack: row.best_pack,
    best_card: row.best_card,
    best_streak: row.best_streak,
    wins: row.wins,
    losses: row.losses,
    packs: row.packs,
  }))
}

export function addCards(userId, cards, source) {
  const now = new Date().toISOString()
  for (const card of cards) {
    state.cards.push({ id: card.uid, user_id: userId, source, created_at: now, payload: clone(card) })
  }
  persist()
}

export function listCards(userId) {
  return state.cards
    .filter((row) => row.user_id === userId)
    .slice()
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 2000)
    .map((row) => ({ id: row.id, source: row.source, createdAt: row.created_at, card: clone(row.payload) }))
}

export function deleteCards(ids) {
  const drop = new Set(ids)
  state.cards = state.cards.filter((row) => !drop.has(row.id))
  persist()
}

export function updateCard(id, card) {
  const row = state.cards.find((item) => item.id === id)
  if (row) row.payload = clone(card)
  persist()
}

export function getBattle(id) {
  const row = state.battles.find((item) => item.id === id)
  return row ? clone(row) : null
}

export function insertBattle(battle) {
  state.battles.push(clone(battle))
  persist()
}

export function saveBattle(battle) {
  const index = state.battles.findIndex((item) => item.id === battle.id)
  if (index >= 0) state.battles[index] = clone(battle)
  persist()
}

export function listBattles(userId) {
  return state.battles
    .filter((row) => row.user_id === userId)
    .slice()
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 30)
    .map((row) => ({
      id: row.id,
      status: row.status,
      result: row.result,
      yourScore: row.your_score,
      oppScore: row.opp_score,
      createdAt: row.created_at,
      payload: clone(row.payload),
    }))
}

function roomFrom(row) {
  if (!row) return null
  return { id: row.id, code: row.code, status: row.status, listed: Boolean(row.listed), createdAt: row.created_at, ...clone(row.payload) }
}

export function getRoomById(id) {
  return roomFrom(state.rooms.find((row) => row.id === id))
}

export function getRoomByCode(code) {
  const needle = String(code || '').toUpperCase()
  return roomFrom(state.rooms.find((row) => row.code === needle))
}

export function listOpenRooms() {
  return state.rooms
    .filter((row) => row.status === 'lobby' && row.listed)
    .slice()
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 20)
    .map(roomFrom)
}

export function insertRoom(room) {
  const { id, code, status, listed, createdAt, ...payload } = room
  state.rooms.push({ id, code, status, listed: Boolean(listed), created_at: createdAt, payload: clone(payload) })
  persist()
}

export function saveRoom(room) {
  const { id, code, status, listed, createdAt, ...payload } = room
  const index = state.rooms.findIndex((row) => row.id === id)
  const next = { id, code: code || state.rooms[index]?.code, status, listed: Boolean(listed), created_at: createdAt || state.rooms[index]?.created_at, payload: clone(payload) }
  if (index >= 0) state.rooms[index] = next
  persist()
}

export function deleteRoom(id) {
  state.rooms = state.rooms.filter((row) => row.id !== id)
  persist()
}

export function getWeights(fallback) {
  return state.weights ? clone(state.weights) : fallback
}

export function saveWeights(weights) {
  state.weights = clone(weights)
  persist()
}

export function listPresets() {
  return state.presets.map((row) => ({ id: row.id, name: row.name, weights: clone(row.weights), createdAt: row.created_at })).reverse()
}

export function insertPreset(preset) {
  state.presets.push({ id: preset.id, name: preset.name, weights: clone(preset.weights), created_at: preset.createdAt })
  persist()
}

export function getPreset(id) {
  const row = state.presets.find((item) => item.id === id)
  if (!row) return null
  return { id: row.id, name: row.name, weights: clone(row.weights), createdAt: row.created_at }
}

export function listSeeds() {
  return state.seeds.map((row) => clone(row))
}

export function replaceSeeds(rows) {
  state.seeds = rows.map((row) => clone(row))
  persist()
}

export function resetUser(user, fresh) {
  deleteCards(listCards(user.id).map((row) => row.id))
  state.battles = state.battles.filter((row) => row.user_id !== user.id)
  Object.assign(user, fresh, { id: user.id, role: user.role, name: user.name, created_at: user.created_at })
  return saveUser(user)
}
