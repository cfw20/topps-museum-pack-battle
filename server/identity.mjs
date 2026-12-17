import { randomUUID } from 'node:crypto'
import { countUsers, getUser, insertUser, saveUser } from './db.mjs'

const COOKIE = 'museum_sid'

export function addAppIdentity(app) {
  app.use((req, res, next) => {
    if (!req.path.startsWith('/api') || req.path === '/api/health') return next()
    try {
      const gateway = readGateway(req)
      if (!gateway && process.env.MUSEUM_STRICT_IDENTITY === '1') {
        res.status(401).json({ error: 'This museum is private. Sign in with your Grok Build account.' })
        return
      }
      const sid = gateway?.id || readCookie(req, COOKIE)
      const created = !sid || !getUser(sid)
      const id = sid || randomUUID()
      let user = getUser(id)
      if (!user) {
        const role = gateway?.role || (countUsers() === 0 ? 'owner' : 'member')
        const name = gateway?.name || (role === 'owner' ? 'Curator' : `Guest ${id.slice(0, 4).toUpperCase()}`)
        user = insertUser(starter(id, name, role))
      } else if (gateway?.role && gateway.role !== user.role && (gateway.role === 'owner' || gateway.role === 'dev')) {
        user.role = gateway.role
        user = saveUser(user)
      }
      user = touchDaily(user)
      if (!gateway && created) {
        res.setHeader('Set-Cookie', `${COOKIE}=${encodeURIComponent(id)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000`)
      }
      req.user = user
      next()
    } catch (error) {
      next(error)
    }
  })
}

function starter(id, name, role) {
  const today = day()
  return {
    id,
    name,
    role,
    coins: 6500,
    gems: 80,
    energy: role === 'owner' ? 8 : 8,
    energy_day: today,
    vip: false,
    streak: 0,
    best_streak: 0,
    wins: 0,
    losses: 0,
    packs: 0,
    ht_tokens: 0,
    best_pack: 0,
    best_card: 0,
    daily_claim: null,
    stats: { achievements: [], nameplates: {}, missions: [], missionDay: null, previews: 0 },
    created_at: new Date().toISOString(),
  }
}

function touchDaily(user) {
  const today = day()
  if (user.energy_day === today) return user
  user.energy = user.vip ? 99 : 8
  user.energy_day = today
  return saveUser(user)
}

function readGateway(req) {
  const id = header(req, 'x-grok-user-id') || header(req, 'x-app-user-id') || header(req, 'x-cursor-user-id')
  const email = header(req, 'x-grok-user-email') || header(req, 'x-app-user-email') || header(req, 'x-cursor-user-email')
  const name = header(req, 'x-grok-user-name') || header(req, 'x-app-user-name') || header(req, 'x-cursor-user-name')
  if (!id && !email) return null
  const roleHeader = (header(req, 'x-grok-app-role') || header(req, 'x-app-user-role') || header(req, 'x-cursor-user-role') || '').toLowerCase()
  const owners = (process.env.MUSEUM_OWNER_EMAILS || '').split(',').map((item) => item.trim().toLowerCase()).filter(Boolean)
  let role = 'member'
  if (roleHeader === 'owner' || roleHeader === 'admin' || (email && owners.includes(email.toLowerCase()))) role = 'owner'
  else if (roleHeader === 'dev' || roleHeader === 'developer') role = 'dev'
  else if (!roleHeader && countUsers() === 0) role = 'owner'
  return { id: id || email, name: name || email || 'Collector', role }
}

function header(req, name) {
  const value = req.headers[name]
  return Array.isArray(value) ? value[0] : value || ''
}

function readCookie(req, name) {
  const raw = req.headers.cookie || ''
  for (const part of raw.split(';')) {
    const [key, ...rest] = part.trim().split('=')
    if (key === name) return decodeURIComponent(rest.join('='))
  }
  return ''
}

function day() {
  return new Date().toISOString().slice(0, 10)
}
