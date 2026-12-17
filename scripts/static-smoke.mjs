import { api } from '../client/src/api.js'
import { staticApi } from '../client/src/staticApi.js'
import { encodeChallenge, decodeChallenge } from '../client/src/challenge.js'
import { streakBonus } from '../server/scoring.mjs'

const state = await staticApi.state()
if (state.user.role !== 'owner' || !state.user.lab) throw new Error('static owner missing')
const catalog = await staticApi.labCatalog()
if (catalog.subsets.length < 20) throw new Error('checklist missing')
const report = await api.odds()
if (!report.groups?.length || typeof api.odds().then !== 'function') throw new Error(`odds missing ${Object.keys(report || {})}`)
const guide = await staticApi.guide()
if (!guide.sections?.length) throw new Error('guide missing')

const hobby = await staticApi.rip('hobby')
if (hobby.opening.cards.length !== 8) throw new Error(`hobby ${hobby.opening.cards.length}`)
const hats = await staticApi.rip('hattrick')
if (hats.opening.cards.length !== 3) throw new Error('hattrick size')
const bought = await staticApi.buy('gems-stack')
if (!bought.item?.sandbox || bought.user.gems < state.user.gems + 80) throw new Error('sandbox buy')
await staticApi.grant({ gems: 120 })
const gold = await staticApi.rip('jackpot')
if (gold.opening.cards.length !== 8 || gold.opening.cards.filter((card) => card.serial === '1/1').length !== 1) throw new Error('museum gold')

let battle = await staticApi.ai({ format: 'hattrick', persona: 'gallery', surge: true })
for (let step = 0; step < 24 && battle.battle.phase !== 'done'; step += 1) {
  battle = battle.battle.reveal < battle.battle.total
    ? await staticApi.next(battle.battle.id)
    : await staticApi.close(battle.battle.id)
}
const closed = battle
if (!['win', 'loss', 'draw'].includes(closed.battle.result)) throw new Error('ai result')

const stock = await staticApi.stock()
const fused = await staticApi.fuse('parallel')
if (fused.opening?.cards?.[0]?.printRun == null) throw new Error('fusion failed')

const spawned = await staticApi.spawn({ subset: 'grail', version: 'grail' })
if (!spawned.opening.cards[0].isGrail) throw new Error('grail spawn')
const book = await staticApi.spawn({ subset: 'kit-book', version: 'base' })
if (book.opening.cards[0].serial !== '1/1') throw new Error('book serial')

const tuned = await staticApi.saveScoring({ ...guide.weights, player: { ...guide.weights.player, legend: 200 } })
if (tuned.weights.player.legend !== 200) throw new Error('weights')
const againGuide = await staticApi.guide()
if (againGuide.weights.player.legend !== 200) throw new Error('weights did not persist')

const entry = await staticApi.enterDuel('hattrick', false)
const opening = await staticApi.freshOpening('hattrick', { surge: false, neutral: true })
const banked = await staticApi.bankOpening(opening.opening.cards, 'hattrick')
if (banked.user.coins < entry.user.coins) throw new Error('bank spent coins')
const code = await encodeChallenge({
  v: 1, format: 'hattrick', surge: false, double: false, name: 'Curator', streak: 0, seed: 7,
  weights: againGuide.weights, cards: opening.opening.cards.map((card) => ({ ...card, score: { total: card.score.total, lines: card.score.lines } })),
})
const decoded = await decodeChallenge(code)
if (decoded.cards.length !== 3) throw new Error('code cards')
const rival = await staticApi.freshOpening('hattrick', { surge: false })
const yours = rival.opening.cards.reduce((sum, card) => sum + card.score.total, 0) + streakBonus(rival.opening.cards.reduce((sum, card) => sum + card.score.total, 0), 0)
const theirs = decoded.cards.reduce((sum, card) => sum + card.score.total, 0)
const awarded = await staticApi.awardDuel({
  format: 'hattrick', persona: 'pass', oppName: 'Night Guest',
  result: yours === theirs ? 'draw' : yours > theirs ? 'win' : 'loss',
  score: yours, oppScore: theirs, cards: rival.opening.cards,
})
if (!awarded.battle?.id) throw new Error('award missing')
const past = await staticApi.history()
if (!past.battles.some((row) => row.id === awarded.battle.id && row.oppName === 'Night Guest')) throw new Error('history missing')
const stored = JSON.parse(localStorage.getItem('museum-gallery-v1'))
if (!stored.users.length || !stored.cards.length || stored.weights.player.legend !== 200) throw new Error('storage shape')
console.log('static smoke ok', { hobby: hobby.opening.cards.length, ai: closed.battle.result, fusion: fused.opening.cards[0].parallel, stock: stock.code, coins: awarded.user.coins })
