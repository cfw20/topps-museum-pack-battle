import assert from 'node:assert/strict'
import { checklistNames, openOpening, spawnOpening, suddenCard } from '../server/engine.mjs'
import { known, uniqueLetters, spellName } from '../server/players.mjs'
import { DEFAULT_WEIGHTS, scoreCard, streakBonus } from '../server/scoring.mjs'
import { oddsReport } from '../server/odds.mjs'

const names = checklistNames()
const missing = names.filter((name) => !known(name))
assert.equal(missing.length, 0, `Unclassified names: ${missing.join(', ')}`)

const rng = mulberry32(2026)
let inserts = 0
let doubleParallel = 0
let autos = { archival: 0 }
for (let i = 0; i < 3000; i++) {
  const opening = openOpening('hobby', { rng, noJackpot: true, weights: DEFAULT_WEIGHTS })
  assert.equal(opening.cards.length, 8, 'hobby pack size')
  const slots = count(opening.cards, (card) => card.slot)
  assert.equal(slots.auto, 1)
  assert.equal(slots.relic, 1)
  assert.equal(slots['auto-relic'], 1)
  assert.ok((slots.parallel || 0) >= 1 && (slots.parallel || 0) <= 2)
  assert.equal((slots.base || 0) + (slots.parallel || 0) + (slots.insert || 0) + 3, 8)
  if (slots.insert) inserts++
  if (slots.parallel === 2) doubleParallel++
  for (const card of opening.cards) {
    assert.ok(card.score.total > 0)
    assert.ok(card.score.lines.length >= 2)
    if (card.serial) assert.match(card.serial, /^\d+\/\d+$/)
  }
}

assert.ok(inserts / 3000 > 0.05 && inserts / 3000 < 0.16, `insert rate ${inserts / 3000}`)
assert.ok(doubleParallel / 3000 > 0.25, `second parallel rate ${doubleParallel / 3000}`)

for (let i = 0; i < 400; i++) {
  const pack = openOpening('hattrick', { rng, weights: DEFAULT_WEIGHTS })
  assert.equal(pack.cards.length, 3)
  const slots = count(pack.cards, (card) => card.slot)
  assert.equal(slots.auto, 1)
  assert.equal(slots.relic, 1)
  assert.equal(slots['auto-relic'], 1)
  assert.equal(slots.base || 0, 0)
  assert.equal(slots.insert || 0, 0)
}

const box = openOpening('hattrick-box', { rng, weights: DEFAULT_WEIGHTS })
assert.equal(box.packs.length, 3)
assert.equal(box.cards.length, 9)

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

const report = oddsReport()
const hobbyAuto = report.groups.find((group) => group.format === 'hobby' && group.slot === 'auto')
assert.ok(hobbyAuto.rows.some((row) => row.name.includes('Archival') && row.published === 6))
assert.ok(hobbyAuto.rows.some((row) => row.published === 28200))
const htAuto = report.groups.find((group) => group.format === 'hattrick' && group.slot === 'auto')
assert.ok(htAuto.rows.some((row) => row.name.includes('Marbleized')))
assert.ok(!hobbyAuto.rows.some((row) => row.name.includes('Marbleized')))

console.log(`self-check ok · inserts ${(inserts / 3000 * 100).toFixed(1)}% · second parallel ${(doubleParallel / 3000 * 100).toFixed(1)}% · names ${names.length}`)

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
