import checklist from '../data/checklist.json' with { type: 'json' }
import { SETS, RAW_BASE, entriesFor } from './odds.mjs'
import { bestTier, normName, profile, shortClub, uniqueLetters } from './players.mjs'
import { scoreCard } from './scoring.mjs'
import { randomId } from './id.mjs'

const THEMES = [
  {
    name: 'Museum of the 90s',
    names: ['Roberto Baggio', 'Zinédine Zidane', 'Alessandro Del Piero', 'Dennis Bergkamp', 'Thierry Henry', 'David Beckham', 'Ronaldo', 'Paolo Maldini', 'Michael Owen', 'Clarence Seedorf', 'Ruud Gullit', 'Marco van Basten', 'Romário', 'Hristo Stoichkov', 'Luís Figo', 'Gabriel Batistuta'],
  },
  {
    name: 'Brazilian Elegance',
    names: ['Ronaldo', 'Ronaldinho', 'Neymar Jr', 'Kaká', 'Romário', 'Cafu'],
  },
  {
    name: 'Tiki-Taka',
    names: ['Xavi Hernández', 'Andrés Iniesta', 'Sergio Busquets', 'Lionel Messi', 'Pedro'],
  },
  {
    name: 'UCL Champions',
    names: ['Lionel Messi', 'Cristiano Ronaldo', 'Zinédine Zidane', 'Thierry Henry', 'Steven Gerrard', 'Frank Lampard', 'Paolo Maldini', 'Andrea Pirlo', 'Kylian Mbappé', 'Erling Haaland', 'Lamine Yamal', 'Jude Bellingham'],
  },
  {
    name: 'US Soccer',
    names: ['David Beckham', 'Sir David Beckham', 'Thierry Henry', 'Frank Lampard', 'Zlatan Ibrahimović', 'Steven Gerrard', 'Kaká', 'Andrea Pirlo', 'Wayne Rooney'],
  },
]

const clubIndex = new Map()
for (const cards of Object.values(checklist.subsets)) {
  for (const card of cards) {
    for (const subject of card.subjects) {
      if (!clubIndex.has(normName(subject.name))) clubIndex.set(normName(subject.name), subject.club)
    }
  }
}

export function walkoutTier(card) {
  if (card.printRun === 1 || card.isGrail || card.isBook) return 'mythic'
  if (card.isRoll || card.flags?.collar || card.flags?.patch || card.flags?.laces || card.flags?.nameplate || (card.printRun && card.printRun <= 25)) return 'epic'
  if (['auto', 'relic', 'auto-relic', 'book'].includes(card.category)) return 'hit'
  return null
}

export function rarityOf(card) {
  if (card.isGrail || card.isBook || card.printRun === 1) return 'grail'
  if (card.flags?.nameplate || card.flags?.boot || (card.printRun && card.printRun <= 5)) return 'mythic'
  if (card.printRun && card.printRun <= 10) return 'legendary'
  if (card.printRun && card.printRun <= 25) return 'epic'
  if (card.printRun && card.printRun <= 99) return 'rare'
  if (card.printRun) return 'uncommon'
  if (card.category === 'base') return 'common'
  if (['auto', 'relic', 'auto-relic'].includes(card.category)) return 'rare'
  return 'uncommon'
}

function personaMult(persona, version) {
  const serial = version?.serial
  const chase = serial === 1 || serial === 3
  const rare = serial != null && serial <= 10
  const epic = serial != null && serial <= 25
  const mid = serial != null && serial <= 75
  if (persona === 'prodigy') return personaMult('rookie', version)
  if (persona === 'auctioneer') return personaMult('highroller', version)
  if (persona === 'rookie') {
    if (chase) return 0.2
    if (rare) return 0.4
    if (epic) return 0.55
    if (mid) return 0.75
    return 1
  }
  if (persona === 'highroller') {
    if (chase) return 2.2
    if (rare) return 1.8
    if (epic) return 1.45
    if (mid) return 1.15
    return 0.95
  }
  if (persona === 'casebreaker') {
    if (chase) return 3.2
    if (rare) return 2.3
    if (epic) return 1.65
    if (mid) return 1.15
    return 0.9
  }
  if (persona === 'archivist') {
    if (chase) return 1.45
    if (rare) return 1.3
    if (epic) return 1.15
    return 1
  }
  if (persona === 'vaultkeeper') {
    if (epic && !chase) return 1.85
    if (chase) return 1.35
    if (rare) return 1.2
    return 0.95
  }
  return 1
}

function luck(persona, version, wager) {
  let mult = personaMult(persona, version)
  if (wager && version?.serial && version.serial <= 25) mult *= 1.7
  if (wager && version?.serial === 1) mult *= 1.35
  return mult
}

function pickWeighted(entries, rng) {
  const total = entries.reduce((sum, entry) => sum + entry.weight, 0)
  if (!entries.length || total <= 0) throw new Error('Empty odds table')
  let roll = rng() * total
  for (const entry of entries) {
    roll -= entry.weight
    if (roll <= 0) return entry
  }
  return entries[entries.length - 1]
}

function stamp(rng, serial) {
  if (serial == null) return null
  const n = 1 + Math.floor(rng() * serial)
  if (serial === 1) return '1/1'
  return `${String(n).padStart(String(serial).length, '0')}/${serial}`
}

function titleOf(subjects, subsetName, signatureCount) {
  if (signatureCount >= 10) return subsetName
  if (subjects.length === 1) return subjects[0].name
  return subjects.map((subject) => subject.name.split(' ').slice(-1)[0]).join(' / ')
}

function clueFor(card) {
  if (card.signatureCount >= 10) return 'Ten signatures in one book'
  if (card.isBook) return 'A bound museum book'
  if (card.signatureCount === 3) return 'Three signatures'
  if (card.signatureCount === 2) return 'Two signatures'
  const subject = card.subjects[0]
  const role = subject.position === 'Player' ? 'Squad player' : subject.position
  return `${role} · ${shortClub(subject.club)}`
}

function decorateSubjects(subjects, rookieSet) {
  return subjects.map((subject) => {
    const info = profile(subject.name)
    const rookie = Boolean(subject.rookie || rookieSet || info.tier === 'rookie')
    return {
      name: subject.name,
      club: subject.club,
      position: info.position,
      tier: info.tier,
      rookie,
    }
  })
}

export function cardSpec(opts = {}) {
  return {
    player: opts.player,
    code: opts.code,
    ownedLetters: opts.ownedLetters,
    ownedByPlayer: opts.ownedByPlayer,
    theme: opts.theme,
    rookie: opts.rookie,
    tier: opts.tier,
    club: opts.club,
  }
}

function findCard(subsetKey, spec, rng) {
  const cards = checklist.subsets[subsetKey]
  if (!cards?.length) throw new Error(`Missing subset ${subsetKey}`)
  let pool = cards
  if (spec?.code) {
    const coded = pool.filter((card) => card.code === spec.code)
    if (coded.length) pool = coded
  }
  if (spec?.player) {
    const needle = normName(spec.player)
    const exact = pool.filter((card) => card.subjects.some((subject) => normName(subject.name) === needle))
    const matched = exact.length
      ? exact
      : pool.filter((card) => card.subjects.some((subject) => normName(subject.name).includes(needle)))
    if (matched.length) pool = matched
  }
  if (spec?.rookie) {
    const matched = pool.filter((card) => card.subjects.some((subject) => subject.rookie || profile(subject.name).tier === 'rookie'))
    if (matched.length) pool = matched
  }
  if (spec?.tier) {
    const matched = pool.filter((card) => card.subjects.some((subject) => profile(subject.name).tier === spec.tier))
    if (matched.length) pool = matched
  }
  if (spec?.club) {
    const needle = normName(spec.club)
    const matched = pool.filter((card) => card.subjects.some((subject) => normName(subject.club) === needle))
    if (matched.length) pool = matched
  }
  return pool[Math.floor(rng() * pool.length)]
}

export function makeCard(subsetKey, version, rng, spec = {}) {
  const subset = SETS[subsetKey]
  const picked = findCard(subsetKey, spec, rng)
  const subjects = decorateSubjects(picked.subjects, subset.flags.includes('rookieSet'))
  const signatureCount = subset.signatures === 'subjects' ? subjects.length : subset.signatures || 0
  const swatchCount = subset.swatches === 'subjects' ? subjects.length : subset.swatches || 0
  const flags = Object.fromEntries(subset.flags.map((flag) => [flag, true]))
  const card = {
    uid: randomId(),
    subsetKey,
    subsetName: subset.name,
    code: picked.code,
    category: subset.category === 'base' && version?.serial ? 'parallel' : subset.category,
    slot: subset.slot === 'parallel' ? (version?.serial ? 'parallel' : 'base') : subset.slot,
    presentation: subset.presentation,
    parallel: version?.name || 'Base',
    parallelId: version?.id || 'base',
    printRun: version?.serial ?? null,
    serial: stamp(rng, version?.serial ?? null),
    subjects,
    title: '',
    playerTier: bestTier(subjects.map((subject) => subject.name)),
    rookie: subjects.some((subject) => subject.rookie),
    signatureCount,
    swatchCount,
    flags,
    isBook: Boolean(flags.book),
    isGrail: Boolean(flags.grail),
    isRoll: Boolean(flags.roll),
    letter: null,
    theme: spec.theme || null,
  }
  card.title = titleOf(subjects, subset.name, signatureCount)
  if (flags.nameplate) {
    const letters = uniqueLetters(subjects[0].name)
    const owned = new Set((spec.ownedByPlayer && spec.ownedByPlayer[normName(subjects[0].name)]) || spec.ownedLetters || [])
    const missing = letters.filter((letter) => !owned.has(letter))
    const pool = missing.length ? missing : letters
    card.letter = pool[Math.floor(rng() * pool.length)]
  }
  card.clue = clueFor(card)
  card.walkout = walkoutTier(card)
  card.rarity = rarityOf(card)
  card.odds = {
    hobby: version?.odds?.hobby ?? null,
    hattrick: version?.odds?.hattrick ?? null,
  }
  return card
}

function scoreAll(cards, weights, modifiers) {
  for (const card of cards) card.score = scoreCard(card, weights, modifiers)
  return cards
}

function drama(card) {
  let value = 0
  if (card.slot === 'base') value = 0
  else if (card.slot === 'parallel') value = 20
  else if (card.slot === 'relic') value = 40
  else if (card.slot === 'insert') value = 55
  else if (card.slot === 'auto') value = 70
  else value = 85
  if (card.printRun && card.printRun <= 25) value += 8
  if (card.printRun === 1 || card.isGrail || card.isBook) value += 20
  value += (card.score?.total || 0) / 100000
  return value
}

function orderCards(cards) {
  return cards.sort((a, b) => drama(a) - drama(b))
}

function rollParallel(rng, persona, wager) {
  const entries = entriesFor('parallel', 'hobby').map((entry) => ({
    ...entry,
    weight: entry.weight * luck(persona, entry.version, wager),
  }))
  return pickWeighted(entries, rng).version
}

// Published insert odds only. Persona and wager luck do not raise how often Roll of Honor or The Grail appears.
const INSERT_CAP = 0.1

function insertEntries() {
  return entriesFor('insert', 'hobby').map((entry) => ({
    ...entry,
    weight: Math.min(0.85, entry.weight),
  }))
}

function rollInsert(rng, opts = {}) {
  const entries = insertEntries()
  if (!entries.length) return null
  if (opts.forceInsert) return pickWeighted(entries, rng)
  let miss = 1
  for (const entry of entries) miss *= (1 - entry.weight)
  const chance = Math.min(INSERT_CAP, 1 - miss)
  if (rng() >= chance) return null
  return pickWeighted(entries, rng)
}

function pickSubsetVersion(keys, rng) {
  const key = keys[Math.floor(rng() * keys.length)]
  const entries = []
  for (const version of SETS[key].versions) {
    const odds = version.odds.hobby ?? version.odds.hattrick
    if (odds == null) continue
    entries.push({ subset: key, version, weight: 1 / odds })
  }
  if (!entries.length) throw new Error(`No versions for ${key}`)
  return pickWeighted(entries, rng)
}

function pickSerialPool(rng, allowed, weightOf) {
  const entries = []
  for (const [key, subset] of Object.entries(SETS)) {
    if (subset.slot === 'insert') continue
    for (const version of subset.versions) {
      if (version.serial == null || !allowed(version.serial)) continue
      entries.push({ subset: key, version, weight: weightOf(version.serial) })
    }
  }
  if (!entries.length) throw new Error('Empty serial pool')
  return pickWeighted(entries, rng)
}

function rollSlot(slot, format, rng, persona, wager) {
  const entries = entriesFor(slot, format).map((entry) => ({
    ...entry,
    weight: entry.weight * luck(persona, entry.version, wager),
  }))
  return pickWeighted(entries, rng)
}

function rollHobbyHit(slot, rng, persona, wager) {
  const entries = entriesFor(slot, 'hobby').map((entry) => ({
    ...entry,
    weight: entry.weight * luck(persona, entry.version, wager),
  }))
  const picked = pickWeighted(entries, rng)
  if (picked.version.serial != null) return picked
  const same = entries.filter((entry) => entry.subset === picked.subset && entry.version.serial != null)
  if (same.length) return pickWeighted(same, rng)
  const any = entries.filter((entry) => entry.version.serial != null)
  if (!any.length) throw new Error(`No numbered ${slot} versions for hobby`)
  return pickWeighted(any, rng)
}

function unnumber(card) {
  card.printRun = null
  card.serial = null
  card.walkout = walkoutTier(card)
  card.rarity = rarityOf(card)
  return card
}

const AUTO_MANIA = ['archival', 'rookie-auto', 'framed-auto', 'dual-auto', 'triple-auto']
const FRAMED_KEYS = ['framed-auto', 'legendary-ink', 'framed-patch']
const DUAL_KEYS = ['dual-auto', 'triple-auto', 'dual-relic', 'triple-relic', 'home-away-relic', 'home-away-auto', 'swatch-dual-auto']
const BOOK_KEYS = ['supreme-script', 'supreme-materials', 'kit-book', 'supreme-script-relic']

function buildHobby(rng, persona, opts) {
  const jackpotChance = opts.forceJackpot ? 1 : ((opts.wager ? 1 / 40 : 1 / 400) * (persona === 'casebreaker' ? 2.5 : 1))
  if (!opts.noJackpot && rng() < jackpotChance) return { cards: buildJackpot(rng, opts), jackpot: true }
  const spec = cardSpec(opts)
  const insert = opts.noInsert ? null : rollInsert(rng, opts)
  const cards = []
  const baseCount = insert ? 3 : 4
  for (let i = 0; i < baseCount; i += 1) cards.push(makeCard('base', RAW_BASE, rng, spec))
  cards.push(makeCard('base', rollParallel(rng, persona, opts.wager), rng, spec))
  // Roll of Honor and The Grail replace a plain base and stay unnumbered, so the box stays at exactly 4 numbered cards.
  if (insert) cards.push(unnumber(makeCard(insert.subset, insert.version, rng, spec)))
  for (const slot of ['auto', 'relic', 'auto-relic']) {
    const hit = rollHobbyHit(slot, rng, persona, opts.wager)
    cards.push(makeCard(hit.subset, hit.version, rng, spec))
  }
  return { cards, jackpot: false }
}

function buildStarter(rng, persona, opts) {
  const cards = [makeCard('base', RAW_BASE, rng, opts), makeCard('base', RAW_BASE, rng, opts)]
  if (rng() < 0.18) {
    const insert = pickWeighted(insertEntries(), rng)
    cards.push(makeCard(insert.subset, insert.version, rng, opts))
  } else {
    cards.push(makeCard('base', rollParallel(rng, persona, false), rng, opts))
  }
  return cards
}

function buildFromKeys(keys, count, rng, opts) {
  return Array.from({ length: count }, () => {
    const hit = pickSubsetVersion(keys, rng)
    return makeCard(hit.subset, hit.version, rng, opts)
  })
}

function buildFramed(rng, persona, opts) {
  const cards = []
  const first = pickSubsetVersion(FRAMED_KEYS, rng)
  cards.push(makeCard(first.subset, first.version, rng, opts))
  for (let i = 0; i < 4; i += 1) {
    if (rng() < 0.55) {
      const hit = pickSubsetVersion(FRAMED_KEYS, rng)
      cards.push(makeCard(hit.subset, hit.version, rng, opts))
    } else {
      const slot = ['auto', 'relic', 'auto-relic'][i % 3]
      const hit = rollSlot(slot, 'hobby', rng, persona, false)
      cards.push(makeCard(hit.subset, hit.version, rng, opts))
    }
  }
  return cards
}

function buildNameplate(rng, persona, opts) {
  const relic = rollSlot('relic', 'hobby', rng, persona, false)
  return [
    makeCard('nameplate', SETS.nameplate.versions[0], rng, opts),
    makeCard('base', RAW_BASE, rng, opts),
    makeCard('base', rollParallel(rng, persona, false), rng, opts),
    makeCard(relic.subset, relic.version, rng, opts),
  ]
}

function buildEmerald(rng, opts) {
  return Array.from({ length: 5 }, () => {
    const hit = pickSerialPool(
      rng,
      (serial) => serial === 1 || serial === 5 || serial === 10 || serial === 25,
      (serial) => (serial === 1 ? 8 : serial === 5 ? 5 : serial === 10 ? 3 : 2),
    )
    return makeCard(hit.subset, hit.version, rng, opts)
  })
}

function buildBooklet(rng, persona, opts) {
  const cards = []
  for (let i = 0; i < 6; i += 1) {
    if (rng() < 0.45) {
      const hit = pickSubsetVersion(BOOK_KEYS, rng)
      cards.push(makeCard(hit.subset, hit.version, rng, opts))
    } else {
      const slot = ['auto', 'relic', 'auto-relic'][i % 3]
      const hit = rollSlot(slot, 'hobby', rng, persona, false)
      cards.push(makeCard(hit.subset, hit.version, rng, opts))
    }
  }
  return cards
}

function buildGod(rng, opts) {
  return Array.from({ length: 10 }, () => {
    const hit = pickSerialPool(rng, (serial) => serial <= 10, (serial) => (serial === 1 ? 4 : serial <= 5 ? 3 : 2))
    return makeCard(hit.subset, hit.version, rng, opts)
  })
}

function buildHatTrick(rng, persona, opts) {
  const spec = cardSpec(opts)
  const cards = ['auto', 'relic', 'auto-relic'].map((slot) => {
    const hit = rollSlot(slot, 'hattrick', rng, persona, opts.wager)
    return makeCard(hit.subset, hit.version, rng, spec)
  })
  return cards
}

function buildVault(rng, opts) {
  const spec = cardSpec(opts)
  const cards = [makeCard('base', RAW_BASE, rng, spec)]
  if (rng() < 0.45) {
    const version = rollParallel(rng, 'rookie', false)
    cards.push(makeCard('base', version, rng, spec))
  } else cards.push(makeCard('base', RAW_BASE, rng, spec))
  const auto = rollSlot('auto', 'hobby', rng, 'rookie', false)
  const relic = rollSlot('relic', 'hobby', rng, 'rookie', false)
  cards.push(makeCard(auto.subset, auto.version, rng, spec))
  cards.push(makeCard(relic.subset, relic.version, rng, spec))
  return cards
}

function versionPick(subsetKey, format, rng) {
  const versions = SETS[subsetKey].versions.filter((version) => version.odds[format] != null)
  const entries = versions.map((version) => ({ version, weight: 1 / version.odds[format] }))
  return pickWeighted(entries, rng).version
}

function buildRookie(rng, opts) {
  const spec = cardSpec({ ...opts, rookie: true })
  const cards = [
    makeCard('base', RAW_BASE, rng, spec),
    makeCard('base', RAW_BASE, rng, spec),
    makeCard('base', rollParallel(rng, 'prodigy', false), rng, spec),
  ]
  for (const key of ['rookie-auto', 'rookie-relic', 'rookie-auto-relic']) {
    cards.push(makeCard(key, versionPick(key, 'hobby', rng), rng, spec))
  }
  return cards
}

function buildRelic(rng, opts) {
  const spec = cardSpec(opts)
  const cards = [
    makeCard('base', RAW_BASE, rng, spec),
    makeCard('base', rollParallel(rng, 'gallery', false), rng, spec),
  ]
  for (let i = 0; i < 2; i += 1) {
    const hit = rollSlot('relic', 'hobby', rng, 'archivist', false)
    cards.push(makeCard(hit.subset, hit.version, rng, spec))
  }
  const specials = [
    ['nameplate', 42],
    ['legacy-boot', 30],
    ['curated-collar', 9],
    ['legacy-laces', 7],
    ['foundation', 7],
    ['framed-patch', 5],
  ].map(([subset, weight]) => ({ subset, version: SETS[subset].versions[0], weight }))
  const special = pickWeighted(specials, rng)
  cards.push(makeCard(special.subset, special.version, rng, spec))
  const autoRelic = rollSlot('auto-relic', 'hobby', rng, 'archivist', false)
  cards.push(makeCard(autoRelic.subset, autoRelic.version, rng, spec))
  return cards
}

function buildLegends(rng, opts) {
  const spec = cardSpec({ ...opts, tier: 'legend' })
  const rollEntries = entriesFor('insert', 'hobby')
    .filter((entry) => entry.subset === 'roll')
    .map((entry) => ({ ...entry, weight: entry.weight * (entry.version.serial && entry.version.serial <= 25 ? 2.4 : 1) }))
  const roll = pickWeighted(rollEntries, rng)
  const ink = versionPick('legendary-ink', 'hobby', rng)
  const relic = rollSlot('relic', 'hobby', rng, 'archivist', false)
  const parallel = rollParallel(rng, 'gallery', false)
  const auto = rollSlot('auto', 'hobby', rng, 'highroller', true)
  return [
    makeCard('roll', roll.version, rng, spec),
    makeCard('legendary-ink', ink, rng, spec),
    makeCard(relic.subset, relic.version, rng, spec),
    makeCard('base', parallel, rng, spec),
    makeCard(auto.subset, auto.version, rng, spec),
  ]
}

function repeatHobby(count, rng, persona, opts) {
  const packs = []
  let jackpot = false
  let theme = null
  for (let i = 0; i < count; i += 1) {
    const built = buildHobby(rng, persona, opts)
    packs.push(built.cards)
    if (built.jackpot) {
      jackpot = true
      theme = built.cards.find((card) => card.theme)?.theme || theme
    }
  }
  return { packs, jackpot, theme }
}

function knownName(name) {
  const key = normName(name)
  if (clubIndex.has(key)) return name
  return null
}

function buildJackpot(rng, opts) {
  const theme = THEMES[Math.floor(rng() * THEMES.length)]
  const pool = []
  const seen = new Set()
  for (const name of theme.names) {
    const real = knownName(name)
    if (!real) continue
    const key = normName(real)
    if (seen.has(key)) continue
    seen.add(key)
    pool.push(real)
  }
  if (pool.length < 8) {
    for (const [key, club] of clubIndex) {
      if (pool.length >= 12) break
      const info = profile(key)
      if (!['legend', 'superstar'].includes(info.tier)) continue
      if (seen.has(key)) continue
      seen.add(key)
      pool.push(info.name)
      void club
    }
  }
  const picked = []
  const bag = [...pool]
  while (picked.length < 8 && bag.length) {
    const index = Math.floor(rng() * bag.length)
    picked.push(bag.splice(index, 1)[0])
  }
  while (picked.length < 8) picked.push(picked[picked.length % Math.max(1, pool.length)] || 'Lionel Messi')
  const cards = picked.map((name, index) => {
    const emerald = index === 7
    const version = emerald
      ? { id: 'emerald', name: 'Emerald', serial: 1 }
      : { id: 'gold7', name: 'Museum Gold', serial: 7 }
    const club = clubIndex.get(normName(name)) || 'Europe'
    const info = profile(name)
    const card = {
      uid: randomId(),
      subsetKey: 'museum-gold',
      subsetName: 'Museum Gold Autographs',
      code: `MG-${index + 1}`,
      category: 'auto',
      slot: 'jackpot',
      presentation: 'jackpot',
      parallel: version.name,
      parallelId: version.id,
      printRun: version.serial,
      serial: stamp(rng, version.serial),
      subjects: [{ name, club, position: info.position, tier: info.tier, rookie: info.tier === 'rookie' }],
      playerTier: info.tier,
      rookie: info.tier === 'rookie',
      signatureCount: 1,
      swatchCount: 0,
      flags: { museumGold: true },
      isBook: false,
      isGrail: false,
      isRoll: false,
      letter: null,
      theme: theme.name,
    }
    card.title = name
    card.clue = `${info.position} · ${shortClub(club)}`
    card.walkout = walkoutTier(card)
    card.rarity = rarityOf(card)
    return card
  })
  return cards
}

function orderPack(cards, format) {
  if (format === 'hattrick' || format === 'hattrick-box' || format === 'showdown') {
    const rank = { relic: 0, auto: 1, 'auto-relic': 2 }
    cards.sort((a, b) => (rank[a.slot] ?? 9) - (rank[b.slot] ?? 9))
    return cards
  }
  return orderCards(cards)
}

function hitTracker(packs) {
  const flat = packs.flat()
  const best = [...flat].sort((a, b) => (b.score?.total || 0) - (a.score?.total || 0))[0]
  return {
    boxes: packs.length,
    plainBase: flat.filter((card) => card.subsetKey === 'base' && !card.printRun).length,
    numberedBase: flat.filter((card) => card.subsetKey === 'base' && card.printRun).length,
    inserts: flat.filter((card) => card.slot === 'insert').map((card) => card.title || card.subsetName),
    autos: flat.filter((card) => card.signatureCount > 0).length,
    relics: flat.filter((card) => card.swatchCount > 0 || card.category === 'relic').length,
    oneOfOnes: flat.filter((card) => card.printRun === 1).map((card) => ({
      title: card.title,
      subset: card.subsetName,
      serial: card.serial,
      uid: card.uid,
    })),
    books: flat.filter((card) => card.isBook).length,
    grails: flat.filter((card) => card.isGrail).length,
    best: best?.title || '',
  }
}

function finalize(format, packs, weights, modifiers, extra = {}) {
  const flat = []
  for (const pack of packs) {
    scoreAll(pack, weights, modifiers)
    orderPack(pack, format)
    flat.push(...pack)
  }
  return {
    id: randomId(),
    format,
    packs,
    cards: flat,
    score: flat.reduce((sum, card) => sum + card.score.total, 0),
    jackpot: Boolean(extra.jackpot),
    theme: extra.theme || packs.flat().find((card) => card.theme)?.theme || null,
    tracker: hitTracker(packs),
  }
}

export function rescoreCards(cards, weights, modifiers = {}) {
  return scoreAll(cards, weights, modifiers)
}

export function openOpening(format, opts = {}) {
  const rng = opts.rng || Math.random
  const persona = opts.persona || 'gallery'
  const weights = opts.weights
  const modifiers = { ...(opts.modifiers || {}) }
  if (Array.isArray(opts.clubs)) modifiers.clubs = opts.clubs.slice(0, 3)
  const spec = cardSpec(opts)
  const shared = {
    ...opts,
    ...spec,
    wager: format === 'wager' || opts.wager,
    forceJackpot: format === 'jackpot' || opts.forceJackpot,
  }
  if (format === 'hattrick-box' || format === 'showdown') {
    const packs = [0, 1, 2].map(() => buildHatTrick(rng, persona, shared))
    return finalize(format, packs, weights, modifiers)
  }
  if (format === 'hattrick') {
    return finalize('hattrick', [buildHatTrick(rng, persona, shared)], weights, modifiers)
  }
  if (format === 'jackpot') {
    const cards = buildJackpot(rng, spec)
    return finalize('jackpot', [cards], weights, modifiers, { jackpot: true, theme: cards[0]?.theme })
  }
  if (format === 'starter') return finalize('starter', [buildStarter(rng, persona, shared)], weights, modifiers)
  if (format === 'autos') return finalize('autos', [buildFromKeys(AUTO_MANIA, 4, rng, shared)], weights, modifiers)
  if (format === 'framed') return finalize('framed', [buildFramed(rng, persona, shared)], weights, modifiers)
  if (format === 'nameplate') return finalize('nameplate', [buildNameplate(rng, persona, shared)], weights, modifiers)
  if (format === 'duals') return finalize('duals', [buildFromKeys(DUAL_KEYS, 5, rng, shared)], weights, modifiers)
  if (format === 'emerald') return finalize('emerald', [buildEmerald(rng, shared)], weights, modifiers)
  if (format === 'booklet') return finalize('booklet', [buildBooklet(rng, persona, shared)], weights, modifiers)
  if (format === 'god') return finalize('god', [buildGod(rng, shared)], weights, modifiers)
  if (format === 'vault') return finalize('vault', [buildVault(rng, shared)], weights, modifiers)
  if (format === 'rookie') return finalize('rookie', [buildRookie(rng, shared)], weights, modifiers)
  if (format === 'relic') return finalize('relic', [buildRelic(rng, shared)], weights, modifiers)
  if (format === 'legends') return finalize('legends', [buildLegends(rng, shared)], weights, modifiers)
  const count = format === 'full' || format === 'case' ? 8
    : format === 'mini' || format === 'mini-case' || format === 'mini-war' || format === 'pyt' ? 4
      : format === 'bo3' ? 3
        : 1
  const hobbyLike = ['hobby', 'wager', 'bo3', 'mini', 'full', 'club', 'mini-case', 'case', 'pyt', 'mini-war']
  if (!hobbyLike.includes(format)) throw new Error(`Unknown format ${format}`)
  const packs = []
  let jackpot = false
  let theme = null
  for (let i = 0; i < count; i += 1) {
    const built = buildHobby(rng, persona, shared)
    if (built.jackpot) jackpot = true
    theme = theme || built.cards.find((card) => card.theme)?.theme || null
    packs.push(built.cards)
  }
  return finalize(format, packs, weights, modifiers, { jackpot, theme })
}

export function spawnOpening(spec, opts = {}) {
  const rng = opts.rng || Math.random
  if (spec.pack) return openOpening(spec.pack, { ...opts, forceJackpot: spec.pack === 'jackpot', noJackpot: spec.pack !== 'jackpot' && spec.pack !== 'wager' })
  const subset = SETS[spec.subset]
  if (!subset) throw new Error('Unknown subset')
  const version = subset.versions.find((item) => item.id === spec.version) || subset.versions[0]
  const card = makeCard(spec.subset, version, rng, { ...spec, ownedByPlayer: opts.ownedByPlayer })
  return finalize('spawn', [[card]], opts.weights, opts.modifiers || {})
}

export function suddenCard(rng, persona, weights, modifiers) {
  const pool = [
    ...entriesFor('auto', 'hobby'),
    ...entriesFor('relic', 'hobby'),
    ...entriesFor('auto-relic', 'hobby'),
    ...entriesFor('parallel', 'hobby'),
  ].map((entry) => ({ ...entry, weight: entry.weight * luck(persona, entry.version, true) * (entry.version.serial && entry.version.serial <= 25 ? 1.8 : 1) }))
  const hit = pickWeighted(pool, rng)
  const card = makeCard(hit.subset, hit.version, rng)
  card.score = scoreCard(card, weights, modifiers)
  card.sudden = true
  return card
}

export function fusionParallel(rng, weights) {
  const entries = entriesFor('parallel', 'hobby')
  const version = pickWeighted(entries, rng).version
  const card = makeCard('base', version, rng)
  card.score = scoreCard(card, weights, {})
  card.fused = true
  return card
}

export const SPAWN_PRESETS = [
  { id: 'emerald-base', label: 'Base Emerald 1/1', subset: 'base', version: 'emerald' },
  { id: 'grail', label: 'The Grail — Zlatan', subset: 'grail', version: 'grail' },
  { id: 'script-book', label: 'Supreme Script 10-Auto Book', subset: 'supreme-script', version: 'base' },
  { id: 'script-emerald', label: 'Supreme Script Book Emerald', subset: 'supreme-script', version: 'emerald' },
  { id: 'script-relic', label: 'Supreme Script Relic Book', subset: 'supreme-script-relic', version: 'emerald' },
  { id: 'materials', label: 'Supreme Materials Book Emerald', subset: 'supreme-materials', version: 'emerald' },
  { id: 'kit', label: 'Kit Construction Book', subset: 'kit-book', version: 'base' },
  { id: 'collar', label: 'Curated Collar 1/1', subset: 'curated-collar', version: 'base' },
  { id: 'collar-auto', label: 'Collar Autograph 1/1', subset: 'collar-auto', version: 'base' },
  { id: 'laces', label: 'Messi Legacy Laces 1/1', subset: 'legacy-laces', version: 'base', code: 'LL-LM' },
  { id: 'foundation', label: 'UEFA Foundation Patch', subset: 'foundation', version: 'base' },
  { id: 'patch', label: 'Framed Autograph Patch', subset: 'framed-patch', version: 'base' },
  { id: 'honor', label: 'Roll of Honor Emerald', subset: 'roll', version: 'emerald' },
  { id: 'marks', label: 'Marks of Excellence Black 1/1', subset: 'marks', version: 'black' },
  { id: 'triple', label: 'Hat-Trick Triple Auto', subset: 'triple-auto', version: 'base' },
  { id: 'nameplate', label: 'Nameplate letter', subset: 'nameplate', version: 'base' },
  { id: 'hobby', label: 'Hobby Box', pack: 'hobby' },
  { id: 'vault', label: 'Single Vault Pack', pack: 'vault' },
  { id: 'hattrick', label: 'Hat-Trick Pack', pack: 'hattrick' },
  { id: 'hattrick-box', label: 'Hat-Trick Box', pack: 'hattrick-box' },
  { id: 'rookie', label: 'Rookie Spotlight', pack: 'rookie' },
  { id: 'relic', label: 'Relic Hunter', pack: 'relic' },
  { id: 'legends', label: 'Legends Vault', pack: 'legends' },
  { id: 'mini-case', label: 'Mini-Case', pack: 'mini-case' },
  { id: 'jackpot', label: 'Museum Gold Jackpot', pack: 'jackpot' },
  { id: 'starter', label: 'Starter Rip Pack', pack: 'starter' },
  { id: 'autos', label: 'Autograph Mania Pack', pack: 'autos' },
  { id: 'framed', label: 'Framed Masters Box', pack: 'framed' },
  { id: 'nameplate-pack', label: 'Nameplate Letter Pack', pack: 'nameplate' },
  { id: 'duals', label: 'Dual & Triple Threat Pack', pack: 'duals' },
  { id: 'emerald', label: 'Emerald Chase Pack', pack: 'emerald' },
  { id: 'booklet', label: 'Booklet Hunt Box', pack: 'booklet' },
  { id: 'god', label: 'Super VIP God Box', pack: 'god' },
  { id: 'mini', label: 'Mini-Case', pack: 'mini' },
  { id: 'full', label: 'Full Case', pack: 'full' },
  { id: 'club', label: 'Pick-Your-Club', pack: 'club' },
]

const SPOTLIGHT = [
  'Lionel Messi', 'Kylian Mbappé', 'Erling Haaland', 'Lamine Yamal', 'Jude Bellingham', 'Ousmane Dembélé',
  'William Saliba', 'Harry Kane', 'Mohamed Salah', 'Bukayo Saka', 'Cole Palmer', 'Pedri', 'Phil Foden',
  'Zinédine Zidane', 'Diego Maradona', 'Ronaldinho', 'Ronaldo', 'Zlatan Ibrahimović', 'Thierry Henry',
  'Paolo Maldini', 'Andrés Iniesta', 'David Beckham', 'Francesco Totti', 'Andrea Pirlo',
]

function hashRng(key) {
  let h = 2166136261
  for (const ch of String(key)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  let a = h >>> 0
  return function rng() {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function spotlightName(subsetKey, index) {
  const cards = checklist.subsets[subsetKey] || []
  const names = []
  for (const card of cards) for (const subject of card.subjects) names.push(subject.name)
  if (!names.length) return null
  const wanted = SPOTLIGHT[index % SPOTLIGHT.length]
  return names.find((name) => normName(name) === normName(wanted)) || names[index % names.length]
}

export function galleryDeck() {
  const cards = []
  const seen = new Set()
  function push(subsetKey, version, spec, odds) {
    const id = `${subsetKey}:${version?.id || 'base'}:${spec.player || ''}:${spec.code || ''}`
    if (seen.has(id)) return
    seen.add(id)
    const card = makeCard(subsetKey, version, hashRng(id), spec)
    card.score = scoreCard(card)
    card.preview = true
    card.odds = { hobby: odds?.hobby ?? null, hattrick: odds?.hattrick ?? null }
    cards.push(card)
  }
  const baseFoil = ['gold', 'sapphire', 'amethyst', 'ruby', 'turquoise', 'topaz', 'black', 'diamond', 'emerald']
  baseFoil.forEach((id, index) => {
    const version = SETS.base.versions.find((item) => item.id === id)
    push('base', version, { player: spotlightName('base', index) }, version.odds)
  })
  push('base', RAW_BASE, { player: spotlightName('base', 3) }, {})
  for (const [key, subset] of Object.entries(SETS)) {
    if (key === 'base') continue
    const versions = subset.versions
    const picks = [versions[0]]
    const emerald = versions.find((version) => version.serial === 1 || version.id === 'emerald')
    const mid = versions.find((version) => version.serial && version.serial <= 50 && version.serial > 1)
    if (mid && !picks.includes(mid)) picks.push(mid)
    if (emerald && !picks.includes(emerald)) picks.push(emerald)
    picks.forEach((version, index) => {
      push(key, version, { player: key === 'grail' ? 'Zlatan Ibrahimović' : spotlightName(key, index) }, version.odds)
    })
  }
  for (const name of SPOTLIGHT) {
    const key = subsetForPlayer(name)
    if (!key) continue
    const version = key === 'base' ? RAW_BASE : SETS[key].versions[0]
    push(key, version, { player: name }, version.odds || {})
  }
  return cards
}

function subsetForPlayer(name) {
  const needle = normName(name)
  const hits = []
  for (const [key, group] of Object.entries(checklist.subsets)) {
    if (!SETS[key]) continue
    if (group.some((card) => card.subjects.some((subject) => normName(subject.name) === needle))) hits.push(key)
  }
  if (hits.includes('base')) return 'base'
  return hits[0] || null
}

export function clubList() {
  return [...new Set(clubIndex.values())].filter(Boolean).sort((a, b) => a.localeCompare(b))
}

export function subsetCatalog() {
  return Object.entries(SETS).map(([key, subset]) => ({
    key,
    name: subset.name,
    category: subset.category,
    count: checklist.subsets[key]?.length || 0,
    versions: subset.versions.map((version) => ({ id: version.id, name: version.name, serial: version.serial })),
  }))
}

export function checklistNames() {
  const names = new Set()
  for (const cards of Object.values(checklist.subsets)) {
    for (const card of cards) for (const subject of card.subjects) names.add(subject.name)
  }
  return [...names]
}

export function nameplatePlayers() {
  return (checklist.subsets.nameplate || []).map((card) => ({
    code: card.code,
    name: card.subjects[0].name,
    club: card.subjects[0].club,
    letters: uniqueLetters(card.subjects[0].name),
  }))
}

export function makeForPlayer(subsetKey, versionId, player, rng, weights) {
  const cards = checklist.subsets[subsetKey] || []
  const needle = normName(player)
  if (!cards.some((card) => card.subjects.some((subject) => normName(subject.name).includes(needle)))) return null
  const subset = SETS[subsetKey]
  const version = subset.versions.find((item) => item.id === versionId) || subset.versions[0]
  const card = makeCard(subsetKey, version, rng, { player })
  card.score = scoreCard(card, weights, {})
  return card
}
