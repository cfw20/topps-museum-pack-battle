import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import portraits from '../client/src/data/portraits.json' with { type: 'json' }
import { checklistNames, clubList, galleryDeck, openOpening, spawnOpening, suddenCard } from '../server/engine.mjs'
import { known, normName, uniqueLetters, spellName } from '../server/players.mjs'
import { DEFAULT_WEIGHTS, presetWeights, scoreCard, streakBonus } from '../server/scoring.mjs'
import { oddsReport } from '../server/odds.mjs'

const names = checklistNames()
const missing = names.filter((name) => !known(name))
assert.equal(missing.length, 0, `Unclassified names: ${missing.join(', ')}`)

const rng = mulberry32(2026)
let inserts = 0
for (let i = 0; i < 3000; i++) {
  const opening = openOpening('hobby', { rng, noJackpot: true, weights: DEFAULT_WEIGHTS })
  assertHobby(opening.cards)
  if (opening.cards.some((card) => card.slot === 'insert')) inserts++
}

assert.ok(inserts / 3000 > 0.05 && inserts / 3000 < 0.16, `insert rate ${inserts / 3000}`)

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

console.log(`self-check ok · inserts ${(inserts / 3000 * 100).toFixed(1)}% · numbered base 1 · plain base 4 · names ${names.length} · photos ${photos} · gallery ${deck.length}`)

function assertHobby(cards) {
  assert.equal(cards.length, 8, 'hobby pack size')
  const plain = cards.filter((card) => card.subsetKey === 'base' && !card.printRun)
  const numbered = cards.filter((card) => card.subsetKey === 'base' && card.printRun)
  const inserts = cards.filter((card) => card.slot === 'insert')
  const slots = count(cards, (card) => card.slot)
  assert.equal(numbered.length, 1, 'strictly one numbered base')
  assert.equal(slots.auto, 1)
  assert.equal(slots.relic, 1)
  assert.equal(slots['auto-relic'], 1)
  assert.ok(inserts.length <= 1)
  if (inserts.length) {
    assert.equal(plain.length, 3, 'insert replaces one plain base')
    assert.ok(inserts.every((card) => card.isRoll || card.isGrail))
  } else {
    assert.equal(plain.length, 4, 'four plain base cards')
  }
  for (const card of cards) {
    assert.ok(card.score.total > 0)
    assert.ok(card.score.lines.length >= 2)
    if (card.serial) assert.match(card.serial, /^\d+\/\d+$/)
  }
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
