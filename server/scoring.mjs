export const DEFAULT_WEIGHTS = {
  type: {
    base: 12,
    parallel: 36,
    insert: 110,
    relic: 80,
    auto: 140,
    autoRelic: 220,
    book: 700,
  },
  serial: {
    none: 1,
    249: 1.35,
    199: 1.55,
    150: 1.85,
    99: 2.3,
    75: 2.7,
    60: 3,
    50: 3.5,
    25: 5.5,
    10: 8.5,
    7: 10,
    5: 13,
    3: 16,
    1: 30,
  },
  player: {
    veteran: 16,
    star: 42,
    rookie: 78,
    superstar: 96,
    legend: 130,
  },
  bonus: {
    rookieBadge: 28,
    dual: 1.65,
    triple: 2.25,
    tenAuto: 4.6,
    jumbo: 55,
    patch: 80,
    collar: 95,
    laces: 70,
    boot: 48,
    dualSwatch: 36,
    tripleSwatch: 64,
    tenPiece: 180,
    book: 280,
    nameplate: 45,
    framed: 40,
    marble: 36,
    grail: 2600,
    roll: 180,
    museumGold: 220,
    chase11: 520,
  },
  streak: { perWin: 0.12, cap: 0.84 },
  rookieSurge: 1.5,
}

const TYPE_KEY = {
  base: 'base',
  parallel: 'parallel',
  insert: 'insert',
  relic: 'relic',
  auto: 'auto',
  'auto-relic': 'autoRelic',
  book: 'book',
}

export function cloneWeights(weights = DEFAULT_WEIGHTS) {
  return structuredClone(weights)
}

export function sanitizeWeights(input) {
  const next = cloneWeights(DEFAULT_WEIGHTS)
  if (!input || typeof input !== 'object') return next
  for (const group of ['type', 'serial', 'player', 'bonus', 'streak']) {
    if (!input[group] || typeof input[group] !== 'object') continue
    for (const key of Object.keys(next[group])) {
      const value = Number(input[group][key])
      if (Number.isFinite(value) && value >= 0 && value <= 20000) next[group][key] = value
    }
  }
  const surge = Number(input.rookieSurge)
  if (Number.isFinite(surge) && surge >= 1 && surge <= 5) next.rookieSurge = surge
  if (next.streak.perWin > 1) next.streak.perWin = 1
  if (next.streak.cap > 3) next.streak.cap = 3
  return next
}

function serialMult(printRun, weights) {
  if (printRun == null) return weights.serial.none ?? 1
  if (weights.serial[printRun] != null) return weights.serial[printRun]
  if (printRun <= 1) return weights.serial[1] ?? 30
  return Number((1 + (weights.serial[1] || 30) / Math.sqrt(printRun)).toFixed(2))
}

export function scoreCard(card, weights = DEFAULT_WEIGHTS, modifiers = {}) {
  const w = weights || DEFAULT_WEIGHTS
  const lines = []
  const typeKey = card.isBook ? 'book' : TYPE_KEY[card.category] || 'base'
  let points = w.type[typeKey] ?? 0
  lines.push({ label: card.subsetName || 'Card', value: String(points), kind: 'base' })

  const serial = serialMult(card.printRun, w)
  if (serial !== 1) {
    points *= serial
    const stamp = card.printRun === 1 ? '1/1' : card.printRun ? `/${card.printRun}` : 'Unnumbered'
    lines.push({ label: `${card.parallel || 'Parallel'} ${stamp}`, value: `×${trim(serial)}`, kind: 'mult' })
  }

  let sig = 1
  const sigCount = card.signatureCount || 0
  if (sigCount >= 10) sig = w.bonus.tenAuto
  else if (sigCount >= 3) sig = w.bonus.triple
  else if (sigCount >= 2) sig = w.bonus.dual
  if (sig !== 1) {
    points *= sig
    lines.push({ label: `${sigCount} signatures`, value: `×${trim(sig)}`, kind: 'mult' })
  }

  const tier = card.playerTier || 'veteran'
  const player = w.player[tier] ?? 0
  points += player
  lines.push({ label: tierLabel(tier), value: `+${player}`, kind: 'add' })

  const flat = []
  const bonus = w.bonus
  if (card.rookie) flat.push(['Rookie badge', bonus.rookieBadge])
  if (card.flags?.jumbo) flat.push(['Jumbo swatch', bonus.jumbo])
  if (card.flags?.patch) flat.push(['Patch', bonus.patch])
  if (card.flags?.collar) flat.push(['Curated collar', bonus.collar])
  if (card.flags?.laces) flat.push(['Match-worn laces', bonus.laces])
  if (card.flags?.boot) flat.push(['Legacy boot', bonus.boot])
  if ((card.swatchCount || 0) >= 10) flat.push(['Ten-piece book', bonus.tenPiece])
  else if ((card.swatchCount || 0) >= 3) flat.push(['Triple swatch', bonus.tripleSwatch])
  else if ((card.swatchCount || 0) >= 2) flat.push(['Dual swatch', bonus.dualSwatch])
  if (card.isBook || card.flags?.book) flat.push(['Book card', bonus.book])
  if (card.flags?.nameplate) flat.push([`Nameplate ${card.letter || 'letter'}`, bonus.nameplate])
  if (card.flags?.framed) flat.push(['Framed', bonus.framed])
  if (card.flags?.marble) flat.push(['Marbleized', bonus.marble])
  if (card.flags?.grail || card.isGrail) flat.push(['The Grail', bonus.grail])
  if (card.flags?.roll || card.isRoll) flat.push(['Roll of Honor', bonus.roll])
  if (card.flags?.museumGold) flat.push(['Museum Gold', bonus.museumGold])
  if (card.printRun === 1) flat.push(['1/1 chase', bonus.chase11])
  for (const [label, value] of flat) {
    if (!value) continue
    points += value
    lines.push({ label, value: `+${value}`, kind: 'add' })
  }

  const surge = Boolean(modifiers.surge && card.rookie)
  if (surge) {
    points *= w.rookieSurge || 1.5
    lines.push({ label: 'Rookie Surge', value: `×${trim(w.rookieSurge || 1.5)}`, kind: 'mult' })
  }

  const total = Math.max(1, Math.round(points))
  return { lines, total, modifiers: { surge } }
}

export function scorePack(cards) {
  return cards.reduce((sum, card) => sum + (card.score?.total || 0), 0)
}

export function streakBonus(raw, streak, weights = DEFAULT_WEIGHTS) {
  const wins = Math.max(0, Number(streak) || 0)
  if (!wins) return 0
  const rate = Math.min(weights.streak?.cap ?? 0.84, wins * (weights.streak?.perWin ?? 0.12))
  return Math.round(raw * rate)
}

export function guideSections(weights = DEFAULT_WEIGHTS) {
  const w = weights
  return [
    {
      title: 'How a card scores',
      body: 'Type points come first. Serial and signature multipliers hit that number. Player tier and special bonuses are added after. Rookie Surge, when the battle is using it, multiplies the finished card. Hot Streak is not inside the card. It pays as extra battle points at the buzzer.',
    },
    {
      title: 'Card type',
      rows: [
        ['Base', w.type.base],
        ['Numbered parallel', w.type.parallel],
        ['Insert', w.type.insert],
        ['Relic', w.type.relic],
        ['Autograph', w.type.auto],
        ['Autograph relic', w.type.autoRelic],
        ['Book', w.type.book],
      ],
    },
    {
      title: 'Serial multiplier',
      rows: [
        ['Unnumbered', `×${w.serial.none}`],
        ['/249', `×${w.serial[249]}`],
        ['/199', `×${w.serial[199]}`],
        ['/150', `×${w.serial[150]}`],
        ['/99', `×${w.serial[99]}`],
        ['/75', `×${w.serial[75]}`],
        ['/60', `×${w.serial[60]}`],
        ['/50', `×${w.serial[50]}`],
        ['/25', `×${w.serial[25]}`],
        ['/10', `×${w.serial[10]}`],
        ['/7 Museum Gold', `×${w.serial[7]}`],
        ['/5', `×${w.serial[5]}`],
        ['/3 Hat-Trick', `×${w.serial[3]}`],
        ['1/1', `×${w.serial[1]} plus +${w.bonus.chase11}`],
      ],
    },
    {
      title: 'Player tier',
      rows: [
        ['Veteran', `+${w.player.veteran}`],
        ['Star', `+${w.player.star}`],
        ['Top rookie', `+${w.player.rookie}`],
        ['Superstar', `+${w.player.superstar}`],
        ['Legend', `+${w.player.legend}`],
      ],
    },
    {
      title: 'Special bonuses',
      rows: [
        ['Rookie badge', `+${w.bonus.rookieBadge}`],
        ['Dual autograph', `×${w.bonus.dual}`],
        ['Triple autograph', `×${w.bonus.triple}`],
        ['10 signatures', `×${w.bonus.tenAuto}`],
        ['Jumbo swatch', `+${w.bonus.jumbo}`],
        ['Patch', `+${w.bonus.patch}`],
        ['Collar', `+${w.bonus.collar}`],
        ['Laces', `+${w.bonus.laces}`],
        ['Boot', `+${w.bonus.boot}`],
        ['Dual swatch', `+${w.bonus.dualSwatch}`],
        ['Triple swatch', `+${w.bonus.tripleSwatch}`],
        ['Ten-piece book', `+${w.bonus.tenPiece}`],
        ['Book card', `+${w.bonus.book}`],
        ['Nameplate letter', `+${w.bonus.nameplate}`],
        ['Framed', `+${w.bonus.framed}`],
        ['Marbleized', `+${w.bonus.marble}`],
        ['Roll of Honor', `+${w.bonus.roll}`],
        ['The Grail', `+${w.bonus.grail}`],
        ['Museum Gold', `+${w.bonus.museumGold}`],
      ],
    },
    {
      title: 'Battle modifiers',
      body: `Rookie Surge multiplies every rookie card by ×${w.rookieSurge}. Hot Streak adds ${Math.round((w.streak.perWin || 0) * 100)}% of your raw pack per win, capped at ${Math.round((w.streak.cap || 0) * 100)}%, and lands at the buzzer. Double-or-Nothing wagers 800 coins on top of the entry. Sudden Death rips one extra card each when the buzzer is tied, up to three times.`,
    },
  ]
}

function tierLabel(tier) {
  if (tier === 'superstar') return 'Superstar'
  if (tier === 'rookie') return 'Top rookie'
  return tier.charAt(0).toUpperCase() + tier.slice(1)
}

function trim(n) {
  return Number(n).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')
}
