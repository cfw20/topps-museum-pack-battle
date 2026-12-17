import {
  advanceRoom, applyPreset, awardDuel, awardTournament, bankOpening, buy, claimDaily, claimMission, closeBattle, createAiBattle, createRoom, emoteBattle, enterDuel, freshOpening,
  emoteRoom, fuse, grant, guide, history, joinRoom, labCatalog, leaderboard, leaveRoom, nameplateView, nextBattle,
  odds, openRooms, presets, readBattle, readRoom, readyRoom, rename, requireLab, rescore, reset, rip, savePreset, simPair,
  seedBoard, spawn, stateFor, stockFusion, suddenPull, updateScoring, vault,
} from './game.mjs'

export function mount(app) {
  const route = (method, path, handler) => {
    app[method](path, (req, res, next) => {
      try {
        const result = handler(req, res)
        if (result && typeof result.then === 'function') result.catch(next)
      } catch (error) {
        next(error)
      }
    })
  }

  route('get', '/api/health', (_req, res) => res.json({ ok: true, product: 'topps-museum-pack-battle' }))
  route('get', '/api/state', (req, res) => res.json(stateFor(req.user)))
  route('post', '/api/profile', (req, res) => res.json({ user: stateFor(rename(req.user, req.body?.name)).user }))
  route('post', '/api/daily', (req, res) => res.json({ user: stateFor(claimDaily(req.user)).user }))
  route('post', '/api/missions/:id/claim', (req, res) => {
    const mission = claimMission(req.user, req.params.id)
    res.json({ mission, user: stateFor(req.user).user })
  })
  route('post', '/api/rip', (req, res) => res.json(rip(req.user, req.body?.format, req.body || {})))
  route('post', '/api/store/:id', (req, res) => res.json(buy(req.user, req.params.id)))
  route('post', '/api/fuse', (req, res) => res.json(fuse(req.user, req.body?.mode === 'pack' ? 'pack' : 'parallel')))
  route('get', '/api/vault', (req, res) => res.json({ cards: vault(req.user) }))
  route('get', '/api/nameplates', (req, res) => res.json({ nameplates: nameplateView(req.user) }))
  route('get', '/api/guide', (_req, res) => res.json(guide()))
  route('get', '/api/odds', (_req, res) => res.json(odds()))
  route('get', '/api/leaderboard', (_req, res) => res.json(leaderboard()))
  route('get', '/api/history', (req, res) => res.json({ battles: history(req.user) }))
  route('post', '/api/battle/ai', (req, res) => res.json(createAiBattle(req.user, req.body || {})))
  route('get', '/api/battle/:id', (req, res) => res.json({ battle: readBattle(req.user, req.params.id) }))
  route('post', '/api/battle/:id/next', (req, res) => res.json(nextBattle(req.user, req.params.id)))
  route('post', '/api/battle/:id/close', (req, res) => res.json(closeBattle(req.user, req.params.id)))
  route('post', '/api/battle/:id/emote', (req, res) => res.json(emoteBattle(req.user, req.params.id, req.body?.emoji)))
  route('get', '/api/rooms', (_req, res) => res.json({ rooms: openRooms() }))
  route('post', '/api/rooms', (req, res) => res.json({ room: createRoom(req.user, req.body || {}) }))
  route('post', '/api/rooms/join', (req, res) => res.json({ room: joinRoom(req.user, req.body?.code) }))
  route('get', '/api/rooms/:id', (req, res) => res.json({ room: readRoom(req.user, req.params.id) }))
  route('post', '/api/rooms/:id/ready', (req, res) => res.json(readyRoom(req.user, req.params.id)))
  route('post', '/api/rooms/:id/advance', (req, res) => res.json(advanceRoom(req.user, req.params.id)))
  route('post', '/api/rooms/:id/emote', (req, res) => res.json(emoteRoom(req.user, req.params.id, req.body?.emoji)))
  route('post', '/api/rooms/:id/leave', (req, res) => res.json(leaveRoom(req.user, req.params.id)))
  route('post', '/api/duel/enter', (req, res) => res.json(enterDuel(req.user, req.body?.format, req.body || {})))
  route('post', '/api/duel/opening', (req, res) => res.json({ opening: freshOpening(req.user, req.body?.format, req.body || {}) }))
  route('post', '/api/duel/bank', (req, res) => res.json(bankOpening(req.user, req.body?.cards || [], req.body?.format)))
  route('post', '/api/duel/award', (req, res) => res.json(awardDuel(req.user, req.body || {})))
  route('post', '/api/duel/sudden', (req, res) => res.json({ card: suddenPull(req.user, req.body || {}) }))
  route('post', '/api/sim', (req, res) => res.json(simPair(req.user, req.body || {})))
  route('post', '/api/tournament/award', (req, res) => res.json(awardTournament(req.user, req.body || {})))
  route('get', '/api/lab/catalog', (req, res) => {
    requireLab(req.user)
    res.json(labCatalog())
  })
  route('get', '/api/lab/presets', (req, res) => {
    requireLab(req.user)
    res.json({ presets: presets(), weights: guide().weights })
  })
  route('put', '/api/lab/scoring', (req, res) => {
    requireLab(req.user)
    const next = updateScoring(req.body?.weights || req.body)
    res.json({ weights: next, sections: guide().sections })
  })
  route('post', '/api/lab/presets', (req, res) => {
    requireLab(req.user)
    res.json({ preset: savePreset(req.body?.name, req.body?.weights) })
  })
  route('post', '/api/lab/presets/:id/apply', (req, res) => {
    requireLab(req.user)
    res.json({ weights: applyPreset(req.params.id), sections: guide().sections })
  })
  route('post', '/api/lab/rescore', (req, res) => {
    requireLab(req.user)
    res.json(rescore(req.user))
  })
  route('post', '/api/lab/grant', (req, res) => {
    requireLab(req.user)
    res.json({ user: grant(req.user, req.body || {}) })
  })
  route('post', '/api/lab/spawn', (req, res) => {
    requireLab(req.user)
    res.json(spawn(req.user, req.body || {}))
  })
  route('post', '/api/lab/reset', (req, res) => {
    requireLab(req.user)
    res.json({ user: reset(req.user) })
  })
  route('post', '/api/lab/stock', (req, res) => {
    requireLab(req.user)
    res.json(stockFusion(req.user))
  })
  route('post', '/api/lab/seed', (req, res) => {
    requireLab(req.user)
    res.json(seedBoard())
  })

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not on the floor plan' }))
  app.use((error, _req, res, _next) => {
    if (res.headersSent) return
    const status = error.status || 500
    if (status >= 500) console.error(error)
    res.status(status).json({ error: error.message || 'The gallery hit a snag' })
  })
}
