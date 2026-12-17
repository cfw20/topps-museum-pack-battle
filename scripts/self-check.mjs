import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import portraits from '../client/src/data/portraits.json' with { type: 'json' }
import signatures from '../client/src/data/signatures.json' with { type: 'json' }
import { checklistNames, clubList, galleryDeck, openOpening, spawnOpening, suddenCard } from '../server/engine.mjs'
import { applyHighs, presentHighs } from '../server/highs.mjs'
import { known, normName, uniqueLetters, spellName } from '../server/players.mjs'
import { DEFAULT_WEIGHTS, presetWeights, scoreCard, streakBonus } from '../server/scoring.mjs'
import { oddsReport } from '../server/odds.mjs'

const names = checklistNames()
const missing = names.filter((name) => !known(name))
assert.equal(missing.length, 0, `Unclassified names: ${missing.join(', ')}`)

const rng = mulberry32(2026)
const samples = 4000
let inserts = 0
let chaseInserts = 0
for (let i = 0; i < samples; i++) {
  const opening = openOpening('hobby', { rng, noJackpot: true, weights: DEFAULT_WEIGHTS })
  if (assertHobbyPack(opening.cards) === 'insert') inserts += 1
  const chase = openOpening('hobby', { rng, noJackpot: true, persona: 'casebreaker', wager: true, weights: DEFAULT_WEIGHTS })
  if (assertHobbyPack(chase.cards) === 'insert') chaseInserts += 1
}
assert.ok(inserts / samples > 0.05 && inserts / samples < 0.13, `insert rate ${inserts / samples}`)
assert.ok(chaseInserts / samples > 0.05 && chaseInserts / samples < 0.13, `wager insert rate ${chaseInserts / samples}`)

const club = clubList().find((name) => name === 'FC Barcelona') || clubList()[0]
for (const format of ['bo3', 'mini', 'full', 'club', 'mini-case', 'case', 'pyt', 'mini-war']) {
  const opening = openOpening(format, { rng, noJackpot: true, club, weights: DEFAULT_WEIGHTS })
  const expected = format === 'bo3' ? 3 : format === 'full' || format === 'case' ? 8 : format === 'club' ? 1 : 4
  assert.equal(opening.packs.length, expected, format)
  for (const pack of opening.packs) assertHobbyPack(pack)
  if (format === 'club') {
    const bases = opening.cards.filter((card) => card.subsetKey === 'base')
    assert.ok(bases.length >= 4)
    assert.ok(bases.every((card) => card.subjects.every((subject) => subject.club === club)))
  }
}

for (let i = 0; i < 30; i++) {
  const forced = openOpening('hobby', { rng, noJackpot: true, forceInsert: true, weights: DEFAULT_WEIGHTS })
  assert.equal(assertHobbyPack(forced.cards, { forceInsert: true }), 'insert')
}

for (let i = 0; i < 200; i++) {
  const pack = openOpening('hattrick', { rng, weights: DEFAULT_WEIGHTS })
  assertHatTrick(pack)
}
for (let i = 0; i < 40; i++) {
  const box = openOpening('hattrick-box', { rng, weights: DEFAULT_WEIGHTS })
  assert.equal(box.packs.length, 3)
  assert.equal(box.cards.length, 9)
  box.packs.forEach((pack, index) => {
    assert.deepEqual(pack.map((card) => card.slot), ['relic', 'auto', 'auto-relic'], `pack ${index + 1}`)
  })
  assert.deepEqual(box.cards.map((card) => card.uid), box.packs.flat().map((card) => card.uid))
}

const starter = openOpening('starter', { rng, weights: DEFAULT_WEIGHTS })
assert.equal(starter.cards.length, 3)
assert.equal(starter.cards.filter((card) => card.slot === 'base' && !card.printRun).length, 2)
assert.ok(['parallel', 'insert'].includes(starter.cards[2].slot))

const autos = openOpening('autos', { rng, weights: DEFAULT_WEIGHTS })
assert.equal(autos.cards.length, 4)
assert.ok(autos.cards.every((card) => card.slot === 'auto' && card.signatureCount >= 1))

const framed = openOpening('framed', { rng, weights: DEFAULT_WEIGHTS })
assert.equal(framed.cards.length, 5)
assert.ok(framed.cards.some((card) => card.flags?.framed))

const plate = openOpening('nameplate', { rng, weights: DEFAULT_WEIGHTS })
assert.equal(plate.cards.length, 4)
assert.equal(plate.cards.filter((card) => card.flags?.nameplate).length, 1)
assert.equal(plate.cards.filter((card) => card.slot === 'base' && !card.printRun).length, 1)
assert.equal(plate.cards.filter((card) => card.slot === 'parallel').length, 1)

const duals = openOpening('duals', { rng, weights: DEFAULT_WEIGHTS })
assert.equal(duals.cards.length, 5)
const dualKeys = new Set(['dual-auto', 'triple-auto', 'dual-relic', 'triple-relic', 'home-away-relic', 'home-away-auto', 'swatch-dual-auto'])
assert.ok(duals.cards.every((card) => dualKeys.has(card.subsetKey)))

const emerald = openOpening('emerald', { rng, weights: DEFAULT_WEIGHTS })
assert.equal(emerald.cards.length, 5)
assert.ok(emerald.cards.every((card) => [1, 5, 10, 25].includes(card.printRun)))

const booklet = openOpening('booklet', { rng, weights: DEFAULT_WEIGHTS })
assert.equal(booklet.cards.length, 6)
let bookHits = 0
for (let i = 0; i < 40; i++) bookHits += openOpening('booklet', { rng, weights: DEFAULT_WEIGHTS }).cards.filter((card) => card.isBook).length
assert.ok(bookHits > 40, `book hits ${bookHits}`)

const god = openOpening('god', { rng, weights: DEFAULT_WEIGHTS })
assert.equal(god.cards.length, 10)
assert.ok(god.cards.every((card) => card.printRun != null && card.printRun <= 10))

const highsUser = {
  best_pack: 5000,
  best_card: 900,
  best_streak: 4,
  stats: {
    missions: [{ id: 'keep' }],
    achievements: ['keep'],
    highs: { pack: 5000, packs: { hobby: { score: 4000 } }, card: { score: 900, player: 'Veteran' }, battle: null, margin: null, streak: 4 },
  },
}
const quiet = applyHighs(highsUser, {
  kind: 'opening', format: 'starter', score: 120, previousPack: 5000, previousCard: 900,
  cards: [{ score: { total: 40 }, subjects: [{ name: 'Quiet' }], parallel: 'Base', serial: null, subsetName: 'Base' }],
})
assert.equal(quiet.length, 0)
assert.equal(highsUser.best_pack, 5000)
assert.equal(highsUser.stats.highs.packs.starter.score, 120)
assert.equal(highsUser.stats.missions[0].id, 'keep')
const formatBest = applyHighs(highsUser, {
  kind: 'opening', format: 'hobby', score: 4500, previousPack: 5000, previousCard: 900,
  cards: [{ score: { total: 800 }, subjects: [{ name: 'Mid' }], parallel: 'Gold', serial: '4/10', subsetName: 'Base' }],
})
assert.ok(formatBest.some((record) => record.kind === 'format'))
assert.equal(formatBest.some((record) => record.kind === 'pack'), false)
assert.equal(highsUser.best_pack, 5000)
const record = applyHighs(highsUser, {
  kind: 'opening', format: 'hobby', score: 6400, previousPack: 5000, previousCard: 900,
  cards: [{ score: { total: 2200 }, subjects: [{ name: 'Lionel Messi' }], parallel: 'Emerald', serial: '1/1', subsetName: 'Base' }],
})
assert.ok(record.some((record) => record.kind === 'pack'))
assert.ok(record.some((record) => record.kind === 'card' && record.player === 'Lionel Messi'))
assert.equal(highsUser.best_pack, 6400)
assert.equal(presentHighs(highsUser).card.serial, '1/1')
applyHighs(highsUser, { kind: 'streak', score: 2, previous: 4 })
assert.equal(highsUser.stats.highs.streak, 4)
assert.equal(highsUser.best_streak, 4)

const revealSource = readFileSync(new URL('../client/src/reveal.jsx', import.meta.url), 'utf8')
const appSource = readFileSync(new URL('../client/src/app.jsx', import.meta.url), 'utf8')
assert.equal(revealSource.includes('setTimeout'), false)
assert.equal(revealSource.includes('setInterval'), false)
assert.equal(appSource.includes('revealOpp'), false)
assert.ok(revealSource.includes('MUSEUM GOLD JACKPOT BOX! (8 AUTOS)'))
assert.ok(appSource.includes('MUSEUM GOLD JACKPOT BOX! (8 AUTOS)'))

const gold = openOpening('jackpot', { rng, weights: DEFAULT_WEIGHTS })
assert.equal(gold.cards.length, 8)
assert.equal(gold.cards.filter((card) => card.printRun === 7).length, 7)
assert.equal(gold.cards.filter((card) => card.printRun === 1).length, 1)
assert.ok(gold.theme)
assert.equal(gold.cards.at(-1).printRun, 1)

const grail = spawnOpening({ subset: 'grail', version: 'grail' }, { rng, weights: DEFAULT_WEIGHTS })
assert.equal(grail.cards[0].title, 'Zlatan Ibrahimović')
assert.equal(grail.cards[0].walkout, 'mythic')
assert.ok(grail.cards[0].score.total > 2000)

const book = spawnOpening({ subset: 'supreme-script', version: 'emerald' }, { rng, weights: DEFAULT_WEIGHTS })
assert.equal(book.cards[0].signatureCount, 10)
assert.equal(book.cards[0].printRun, 1)
assert.ok(book.cards[0].score.lines.some((line) => line.label.includes('10')))
assert.ok(book.cards[0].score.total > 50000)

const kit = spawnOpening({ subset: 'kit-book', version: 'base' }, { rng, weights: DEFAULT_WEIGHTS })
assert.equal(kit.cards[0].serial, '1/1')
assert.equal(kit.cards[0].isBook, true)

const letters = uniqueLetters('Harry Kane')
assert.deepEqual(letters, ['H', 'A', 'R', 'Y', 'K', 'N', 'E'])
assert.equal(spellName('Harry Kane', ['H', 'A', 'R']), 'Harr▢ ▢a▢▢')

const laces = spawnOpening({ subset: 'legacy-laces', version: 'base', code: 'LL-LM' }, { rng, weights: DEFAULT_WEIGHTS })
assert.equal(laces.cards[0].subjects[0].name, 'Lionel Messi')
assert.equal(laces.cards[0].serial, '1/1')

const surge = scoreCard({ ...grail.cards[0], rookie: true, playerTier: 'rookie' }, DEFAULT_WEIGHTS, { surge: true })
assert.ok(surge.lines.some((line) => line.label === 'Rookie Surge'))
assert.equal(streakBonus(1000, 3, DEFAULT_WEIGHTS), 360)

const sudden = suddenCard(rng, 'casebreaker', DEFAULT_WEIGHTS, {})
assert.ok(sudden.score.total > 0)

const vault = openOpening('vault', { rng, weights: DEFAULT_WEIGHTS })
assert.equal(vault.cards.length, 4)
assert.equal(vault.cards.filter((card) => card.slot === 'auto').length, 1)
assert.equal(vault.cards.filter((card) => card.slot === 'relic').length, 1)
assert.ok(vault.cards.filter((card) => card.subsetKey === 'base' && card.printRun).length <= 1)

const rookie = openOpening('rookie', { rng, weights: DEFAULT_WEIGHTS })
assert.equal(rookie.cards.length, 6)
assert.ok(rookie.cards.filter((card) => card.rookie || String(card.subsetKey).includes('rookie')).length >= 3)

const relicPack = openOpening('relic', { rng, weights: DEFAULT_WEIGHTS })
assert.equal(relicPack.cards.length, 6)
assert.ok(relicPack.cards.some((card) => ['nameplate', 'boot', 'collar', 'laces', 'patch'].includes(card.presentation)))

const legends = openOpening('legends', { rng, weights: DEFAULT_WEIGHTS })
assert.equal(legends.cards.length, 5)
assert.ok(legends.cards.some((card) => card.subsetKey === 'roll'))
assert.ok(legends.cards.some((card) => card.subsetKey === 'legendary-ink'))

const mini = openOpening('mini-case', { rng, noJackpot: true, weights: DEFAULT_WEIGHTS })
assert.equal(mini.packs.length, 4)
assert.equal(mini.cards.length, 32)
assert.equal(mini.tracker.boxes, 4)
assert.equal(mini.tracker.numberedBase, 4)
for (const pack of mini.packs) assertHobby(pack)

const full = openOpening('case', { rng, noJackpot: true, weights: DEFAULT_WEIGHTS })
assert.equal(full.packs.length, 8)
assert.equal(full.cards.length, 64)
assert.equal(full.tracker.numberedBase, 8)
assert.ok(full.tracker.oneOfOnes)

const series = openOpening('bo3', { rng, noJackpot: true, weights: DEFAULT_WEIGHTS })
assert.equal(series.packs.length, 3)
for (const pack of series.packs) assertHobby(pack)
const wager = openOpening('wager', { rng, noJackpot: true, weights: DEFAULT_WEIGHTS })
assertHobby(wager.cards)
const pyt = openOpening('pyt', { rng, noJackpot: true, weights: DEFAULT_WEIGHTS })
assert.equal(pyt.packs.length, 4)
for (const pack of pyt.packs) assertHobby(pack)

const showdown = openOpening('showdown', { rng, weights: DEFAULT_WEIGHTS })
assert.equal(showdown.packs.length, 3)
assert.equal(showdown.cards.length, 9)
showdown.packs.forEach((pack, index) => {
  assert.deepEqual(pack.map((card) => card.slot), ['relic', 'auto', 'auto-relic'], `showdown pack ${index + 1}`)
})

const deck = galleryDeck()
const foils = new Set(deck.filter((card) => card.subsetKey === 'base' && card.printRun).map((card) => card.parallelId))
for (const id of ['gold', 'sapphire', 'amethyst', 'ruby', 'turquoise', 'topaz', 'black', 'diamond', 'emerald']) {
  assert.ok(foils.has(id), `gallery missing ${id}`)
}
assert.ok(deck.some((card) => card.subjects.some((subject) => subject.name === 'Diego Maradona')))
assert.ok(deck.some((card) => card.isGrail && card.title.includes('Zlatan')))
assert.ok(deck.some((card) => card.isBook && card.printRun === 1))
assert.ok(deck.some((card) => card.presentation === 'collar'))
assert.ok(deck.some((card) => card.presentation === 'laces'))
assert.ok(deck.some((card) => card.flags?.framed && card.flags?.patch))
assert.ok(clubList().length >= 20)

const boosted = scoreCard(laces.cards[0], DEFAULT_WEIGHTS, { relicRampage: true, lowNumber: true, legendBoost: true, clubs: ['Paris Saint-Germain'] })
assert.ok(boosted.lines.some((line) => line.label === 'Relic Rampage'))
assert.ok(boosted.lines.some((line) => line.label === 'Low-Numbered Bounty'))
assert.ok(boosted.lines.some((line) => line.label === 'Legend Boost'))
assert.ok(presetWeights('highroller').bonus.grail > DEFAULT_WEIGHTS.bonus.grail)
assert.ok(presetWeights('rookie').player.rookie > DEFAULT_WEIGHTS.player.rookie)
assert.equal(presetWeights('standard').type.base, DEFAULT_WEIGHTS.type.base)

const report = oddsReport()
const hobbyAuto = report.groups.find((group) => group.format === 'hobby' && group.slot === 'auto')
assert.ok(hobbyAuto.rows.some((row) => row.name.includes('Archival') && row.published === 6))
assert.ok(hobbyAuto.rows.some((row) => row.published === 28200))
const htAuto = report.groups.find((group) => group.format === 'hattrick' && group.slot === 'auto')
assert.ok(htAuto.rows.some((row) => row.name.includes('Marbleized')))
assert.ok(!hobbyAuto.rows.some((row) => row.name.includes('Marbleized')))

const photoStars = ['Lionel Messi', 'Zinédine Zidane', 'Diego Maradona', 'Ronaldinho', 'Ronaldo', 'Zlatan Ibrahimović', 'Erling Haaland', 'Kylian Mbappé', 'Lamine Yamal', 'Jude Bellingham', 'Ousmane Dembélé', 'William Saliba', 'David Beckham', 'Andrés Iniesta', 'Pedri']
let photos = 0
for (const name of names) {
  const row = portraits.players[normName(name)]
  assert.ok(row, `missing portrait ${name}`)
  assert.equal(existsSync(fileURLToPath(new URL(`../client/public/players/${row.file}`, import.meta.url))), true, row.file)
  if (!row.illustrated) photos += 1
}
for (const name of photoStars) assert.equal(portraits.players[normName(name)].illustrated, false, `${name} should be a photo`)
for (const row of Object.values(portraits.players)) assert.doesNotMatch(row.source || '', /Shildt|Cardinals|baseball/i)

const unique = new Set([...names].map((name) => normName(name)))
assert.equal(signatures.counts.players, unique.size, 'signature manifest covers every checklist player')
assert.equal(signatures.counts.verifiedReal, signatures.counts.wikidata + signatures.counts.commons)
assert.equal(signatures.counts.unavailable + signatures.counts.verifiedReal, signatures.counts.players)
assert.equal(signatures.counts.inkFallback || 0, 0, 'generated ink signatures are not shipped')
for (const name of names) {
  const row = signatures.players[normName(name)]
  assert.ok(row, `missing signature row ${name}`)
  assert.equal(row.kind === 'ink' || Boolean(row.d), false, `${name} must not use a generated signature`)
  if (row.kind === 'unavailable') {
    assert.equal(row.file || '', '')
  } else {
    assert.ok(row.kind === 'wikidata' || row.kind === 'commons', `${name} signature kind`)
    assert.match(row.file, /\.png$/)
    assert.equal(existsSync(fileURLToPath(new URL(`../client/public/signatures/${row.file}`, import.meta.url))), true, row.file)
  }
}
assert.equal(signatures.players[normName('Jude Bellingham')].kind, 'unavailable', 'no public Jude Bellingham signature')
if (portraits.counts) {
  const cutoutSum = portraits.counts.thesportsdb + portraits.counts.wikimedia + (portraits.counts.thesportsdbRembg || 0) + portraits.counts.illustrated
  assert.equal(cutoutSum, portraits.counts.players, 'cutout counts')
  assert.equal(portraits.counts.players, unique.size, 'cutout manifest covers every checklist player')
  for (const name of photoStars) {
    const row = portraits.players[normName(name)]
    assert.equal(row.cutout, true, `${name} should be a transparent cutout`)
    assert.notEqual(row.origin, 'silhouette', `${name} should not be a silhouette`)
  }
}

console.log(`self-check ok · inserts ${(inserts / samples * 100).toFixed(1)}% · wager inserts ${(chaseInserts / samples * 100).toFixed(1)}% · numbered cards 4 · names ${names.length} · photos ${photos} · gallery ${deck.length} · signatures real ${signatures.counts.verifiedReal} unavailable ${signatures.counts.unavailable}`)

function assertHobbyPack(cards, { forceInsert = false } = {}) {
  assert.equal(cards.length, 8)
  if (cards.some((card) => card.slot === 'jackpot' || card.flags?.museumGold)) return 'jackpot'
  const bases = cards.filter((card) => card.subsetKey === 'base' && card.slot === 'base' && !card.printRun).length
  const parallels = cards.filter((card) => card.slot === 'parallel').length
  const insertCards = cards.filter((card) => card.slot === 'insert')
  const insertCount = insertCards.length
  const slots = count(cards, (card) => card.slot)
  const numbered = cards.filter((card) => card.printRun)
  const hits = cards.filter((card) => card.slot === 'auto' || card.slot === 'relic' || card.slot === 'auto-relic')
  assert.equal(parallels, 1)
  assert.equal(slots.auto, 1)
  assert.equal(slots.relic, 1)
  assert.equal(slots['auto-relic'], 1)
  assert.equal(numbered.length, 4, `hobby box must have exactly 4 numbered cards, got ${numbered.map((card) => card.subsetName).join(', ')}`)
  assert.equal(hits.length, 3, 'three hit slots')
  assert.ok(hits.every((card) => card.printRun), 'every hobby hit is serial-numbered')
  assert.ok(insertCards.every((card) => !card.printRun), 'hobby inserts stay unnumbered')
  if (forceInsert || insertCount) {
    assert.equal(insertCount, 1)
    assert.equal(bases, 3)
    assert.ok(insertCards.every((card) => card.isRoll || card.isGrail))
  } else {
    assert.equal(bases, 4)
  }
  assert.equal(bases + parallels + insertCount + 3, 8)
  for (const card of cards) {
    assert.ok(card.score.total > 0)
    assert.ok(card.score.lines.length >= 2)
    if (card.serial) assert.match(card.serial, /^\d+\/\d+$/)
  }
  return insertCount ? 'insert' : 'standard'
}

function assertHobby(cards) {
  return assertHobbyPack(cards)
}

function assertHatTrick(opening) {
  assert.equal(opening.cards.length, 3)
  assert.deepEqual(opening.cards.map((card) => card.slot), ['relic', 'auto', 'auto-relic'])
  assert.equal(opening.packs.length, 1)
}

function count(list, get) {
  const out = {}
  for (const item of list) {
    const key = get(item)
    out[key] = (out[key] || 0) + 1
  }
  return out
}

function mulberry32(seed) {
  let a = seed >>> 0
  return function rng() {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
