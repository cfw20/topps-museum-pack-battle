import {
  awardDuel, awardTournament, bankOpening, buy, claimDaily, claimMission, closeBattle, createAiBattle, emoteBattle, enterDuel, freshOpening,
  fuse, grant, guide, history, labCatalog, leaderboard, nameplateView, nextBattle, odds, presets, readBattle, rename,
  rescore, reset, rip, savePreset, applyPreset, seedBoard, simPair, spawn, stateFor, stockFusion, suddenPull, updateScoring, vault,
} from '../../server/game.mjs'
import { getUser, insertUser, saveUser, sessionId, setSession } from './localdb.js'

function today() {
  return new Date().toISOString().slice(0, 10)
}

function starter(id) {
  return {
    id,
    name: 'Curator',
    role: 'owner',
    coins: 6500,
    gems: 80,
    energy: 8,
    energy_day: today(),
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

export function ensureUser() {
  let user = sessionId() ? getUser(sessionId()) : null
  if (!user) {
    user = insertUser(starter(crypto.randomUUID()))
    setSession(user.id)
  }
  const day = today()
  if (user.energy_day !== day) {
    user.energy = user.vip ? 99 : 8
    user.energy_day = day
    user = saveUser(user)
  }
  return user
}

function run(fn) {
  return fn(ensureUser())
}

export const staticApi = {
  state: () => run(stateFor),
  rename: (name) => ({ user: stateFor(rename(ensureUser(), name)).user }),
  daily: () => run((user) => ({ user: stateFor(claimDaily(user)).user })),
  claim: (id) => run((user) => {
    const mission = claimMission(user, id)
    return { mission, user: stateFor(user).user }
  }),
  rip: (format, opts) => run((user) => rip(user, format, opts || {})),
  buy: (id) => run((user) => buy(user, id)),
  fuse: (mode) => run((user) => fuse(user, mode)),
  vault: () => ({ cards: vault(ensureUser()) }),
  nameplates: () => ({ nameplates: nameplateView(ensureUser()) }),
  guide: () => guide(),
  odds: () => odds(),
  board: () => leaderboard(),
  history: () => ({ battles: history(ensureUser()) }),
  ai: (body) => run((user) => createAiBattle(user, body || {})),
  battle: (id) => ({ battle: readBattle(ensureUser(), id) }),
  next: (id) => nextBattle(ensureUser(), id),
  close: (id) => closeBattle(ensureUser(), id),
  emote: (id, emoji) => emoteBattle(ensureUser(), id, emoji),
  enterDuel: (format, double) => enterDuel(ensureUser(), format, { double }),
  freshOpening: (format, opts) => ({ opening: freshOpening(ensureUser(), format, opts || {}) }),
  bankOpening: (cards, format) => bankOpening(ensureUser(), cards, format),
  awardDuel: (body) => awardDuel(ensureUser(), body || {}),
  sudden: (surge) => ({ card: suddenPull(ensureUser(), typeof surge === 'object' && surge ? surge : { surge }) }),
  simPair: (body) => simPair(ensureUser(), body || {}),
  awardTournament: (body) => awardTournament(ensureUser(), body || {}),
  labCatalog: () => labCatalog(),
  labPresets: () => ({ presets: presets(), weights: guide().weights }),
  saveScoring: (weights) => {
    const next = updateScoring(weights)
    return { weights: next, sections: guide().sections }
  },
  savePreset: (name, weights) => ({ preset: savePreset(name, weights) }),
  applyPreset: (id) => ({ weights: applyPreset(id), sections: guide().sections }),
  rescore: () => rescore(ensureUser()),
  grant: (body) => ({ user: grant(ensureUser(), body || {}) }),
  spawn: (body) => spawn(ensureUser(), body || {}),
  reset: () => ({ user: reset(ensureUser()) }),
  seed: () => seedBoard(),
  stock: () => stockFusion(ensureUser()),
}
