export function applyHighs(user, event) {
  if (!user.stats || typeof user.stats !== 'object') user.stats = {}
  if (!user.stats.highs || typeof user.stats.highs !== 'object') {
    user.stats.highs = { pack: 0, packs: {}, card: null, battle: null, margin: null, streak: 0 }
  }
  const highs = user.stats.highs
  if (!highs.packs || typeof highs.packs !== 'object') highs.packs = {}
  const records = []

  if (event.kind === 'opening') {
    const score = Number(event.score) || 0
    const previous = Math.max(Number(highs.pack) || 0, Number(event.previousPack) || 0)
    if (score > previous) {
      highs.pack = score
      user.best_pack = score
      records.push({ kind: 'pack', label: 'Best pack', score, format: event.format })
    } else {
      highs.pack = previous
      user.best_pack = Math.max(Number(user.best_pack) || 0, score, previous)
    }
    const prevType = Number(highs.packs[event.format]?.score) || 0
    if (score > prevType) {
      highs.packs[event.format] = { score, at: new Date().toISOString() }
      if (prevType > 0 || score >= previous) {
        records.push({ kind: 'format', format: event.format, score })
      }
    }
    const prevCard = Math.max(Number(highs.card?.score) || 0, Number(event.previousCard) || 0)
    let best = null
    for (const card of event.cards || []) {
      const total = Number(card?.score?.total) || 0
      if (total > (user.best_card || 0)) user.best_card = total
      if (!best || total > (Number(best.score?.total) || 0)) best = card
    }
    const bestTotal = Number(best?.score?.total) || 0
    if (best && bestTotal > prevCard) {
      highs.card = {
        score: bestTotal,
        title: best.title || '',
        player: (best.subjects || []).map((subject) => subject.name).filter(Boolean).join(' / '),
        parallel: best.parallel || '',
        serial: best.serial || null,
        subsetName: best.subsetName || '',
        format: event.format,
        at: new Date().toISOString(),
      }
      user.best_card = Math.max(user.best_card || 0, bestTotal)
      records.push({
        kind: 'card',
        label: 'Best card',
        score: bestTotal,
        player: highs.card.player,
        parallel: highs.card.parallel,
        serial: highs.card.serial,
      })
    }
  }

  if (event.kind === 'battle') {
    const score = Number(event.score) || 0
    const prev = Number(highs.battle?.score) || 0
    if (score > prev) {
      highs.battle = {
        score,
        opp: Number(event.opp) || 0,
        format: event.format,
        oppName: event.oppName || 'Rival',
        result: event.result,
        at: new Date().toISOString(),
      }
      records.push({ kind: 'battle', label: 'Best battle score', score })
    }
    if (event.result === 'win') {
      const margin = score - (Number(event.opp) || 0)
      const prevMargin = Number(highs.margin?.margin) || 0
      if (margin > prevMargin) {
        highs.margin = {
          margin,
          score,
          opp: Number(event.opp) || 0,
          format: event.format,
          oppName: event.oppName || 'Rival',
          at: new Date().toISOString(),
        }
        records.push({ kind: 'margin', label: 'Biggest win margin', score: margin })
      }
    }
  }

  if (event.kind === 'streak') {
    const score = Number(event.score) || 0
    const prev = Number(event.previous) || 0
    if (score > prev) {
      highs.streak = score
      user.best_streak = Math.max(user.best_streak || 0, score)
      records.push({ kind: 'streak', label: 'Longest win streak', score })
    } else if ((Number(highs.streak) || 0) < prev) {
      highs.streak = prev
    }
  }

  return records
}

export function presentHighs(user) {
  const highs = user?.stats?.highs || {}
  const pack = Math.max(Number(highs.pack) || 0, Number(user?.best_pack) || 0)
  const cardScore = Math.max(Number(highs.card?.score) || 0, Number(user?.best_card) || 0)
  const streak = Math.max(Number(highs.streak) || 0, Number(user?.best_streak) || 0)
  return {
    pack,
    packs: highs.packs && typeof highs.packs === 'object' ? highs.packs : {},
    card: highs.card && Number(highs.card.score) === cardScore ? highs.card : null,
    cardScore,
    battle: highs.battle || null,
    margin: highs.margin || null,
    streak,
  }
}
