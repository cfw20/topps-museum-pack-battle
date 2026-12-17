import { randomId } from './id.mjs'
import { RAW_BASE, oddsReport } from './odds.mjs'
import { applyHighs, presentHighs } from './highs.mjs'
import { DEFAULT_WEIGHTS, SCORING_MODES, guideSections, normalizeModifiers, presetWeights, sanitizeWeights, scoreCard, streakBonus } from './scoring.mjs'
import {
  SPAWN_PRESETS, clubList, fusionParallel, makeCard, makeForPlayer, nameplatePlayers, openOpening, rescoreCards, spawnOpening, subsetCatalog, suddenCard,
} from './engine.mjs'
import { normName, spellName } from './players.mjs'
import {
  addCards, deleteCards, getBattle, getPreset, getRoomByCode, getRoomById, getUser, getWeights, insertBattle,
  insertPreset, insertRoom, listBattles, listCards, listOpenRooms, listPresets, listSeeds, leaderUsers,
  replaceSeeds, resetUser, saveBattle, saveRoom, saveUser, saveWeights, updateCard, deleteRoom, transaction,
} from './db.mjs'

export const PERSONAS = {
  rookie: { id: 'rookie', name: 'Rookie Collector', title: 'First night in the gallery', mark: 'RC' },
  prodigy: { id: 'prodigy', name: 'The Prodigy', title: 'Only wants the rookies', mark: 'PR' },
  gallery: { id: 'gallery', name: 'Gallery Regular', title: 'Knows every wall label', mark: 'GR' },
  archivist: { id: 'archivist', name: 'Night Archivist', title: 'Reads the relic before the name', mark: 'NA' },
  vaultkeeper: { id: 'vaultkeeper', name: 'Vault Keeper', title: 'Speaks in serial numbers', mark: 'VK' },
  highroller: { id: 'highroller', name: 'High Roller', title: 'Buys the case, not the single', mark: 'HR' },
  auctioneer: { id: 'auctioneer', name: 'The Auctioneer', title: 'Puts a price on every hit', mark: 'AU' },
  casebreaker: { id: 'casebreaker', name: 'Case Breaker', title: 'Hunts the one-of-one', mark: 'CB' },
}

export const SLEEVES = [
  { id: 'obsidian', name: 'Obsidian Gold', detail: 'Black marble stock and gold foil' },
  { id: 'emerald', name: 'Emerald Vault', detail: 'Green vault glass around every card' },
  { id: 'sapphire', name: 'Royal Sapphire', detail: 'Blue steel frame and silver sheen' },
  { id: 'crimson', name: 'Crimson Velvet', detail: 'A red velvet tray' },
]

function product(label, recipe, extra) {
  return { label, recipe, detail: recipe, ...extra }
}

export const COSTS = {
  hobby: product('Hobby Box', 'Exactly 4 numbered · 4 base · 1 #d · 3 hits', { energy: 1, coinAlt: 400, category: 'official', battle: true, hobbyPacks: 1 }),
  hattrick: product('Hat-Trick Pack', 'Relic · Auto · Auto Relic', { energy: 2, coinAlt: 750, category: 'official', battle: true, hobbyPacks: 0 }),
  'hattrick-box': product('Hat-Trick Box', '3 Packs · Relic → Auto → Auto Relic', { energy: 4, coinAlt: 2000, category: 'official', battle: false, hobbyPacks: 0 }),
  bo3: product('Best of 3 Hobby', '3 Hobby Boxes', { energy: 3, coinAlt: 1100, category: 'official', battle: true, hobbyPacks: 3 }),
  showdown: product('Hat-Trick Showdown', '3 Hat-Trick Packs', { energy: 4, coinAlt: 1800, category: 'official', battle: true, hobbyPacks: 0 }),
  starter: product('Starter Rip Pack', '2 Base · 1 Chase', { coins: 150, category: 'specialty', battle: true, hobbyPacks: 0 }),
  vault: product('Single Vault Pack', '2 Base · 1 Auto · 1 Relic', { energy: 1, coinAlt: 250, category: 'specialty', battle: true, hobbyPacks: 0 }),
  autos: product('Autograph Mania Pack', 'All Autos', { energy: 2, coinAlt: 900, category: 'specialty', battle: true, hobbyPacks: 0 }),
  framed: product('Framed Masters Box', 'Guaranteed Framed', { energy: 2, coinAlt: 1100, category: 'specialty', battle: true, hobbyPacks: 0 }),
  nameplate: product('Nameplate Letter Pack', 'Guaranteed Nameplate', { energy: 1, coinAlt: 650, category: 'specialty', battle: true, hobbyPacks: 0 }),
  rookie: product('Rookie Spotlight', 'Rookie Hits', { energy: 2, coinAlt: 650, category: 'specialty', battle: true, hobbyPacks: 0 }),
  relic: product('Relic Hunter', 'Guaranteed Special Relic', { energy: 2, coinAlt: 900, category: 'specialty', battle: true, hobbyPacks: 0 }),
  legends: product('Legends Vault', 'Roll · Ink · Icons', { energy: 3, coinAlt: 1200, category: 'specialty', battle: true, hobbyPacks: 0 }),
  duals: product('Dual & Triple Threat Pack', 'Duals & Triples', { energy: 2, coinAlt: 1000, category: 'specialty', battle: true, hobbyPacks: 0 }),
  emerald: product('Emerald Chase Pack', 'Boosted /25 · /10 · /5 · 1/1', { gems: 35, energy: 1, coinAlt: 1400, category: 'specialty', battle: true, hobbyPacks: 0 }),
  wager: product('High-Roller Wager', 'Hobby Box · Hot Odds', { gems: 30, energy: 1, coinAlt: 400, category: 'cases', battle: true, hobbyPacks: 1 }),
  jackpot: product('Museum Gold Chase', '8 Autos · /7 + 1/1', { gems: 100, category: 'cases', battle: false, hobbyPacks: 0 }),
  booklet: product('Booklet Hunt Box', 'Booklet Hunt', { gems: 75, category: 'cases', battle: true, hobbyPacks: 0 }),
  god: product('Super VIP God Box', 'Guaranteed /10 or Better', { gems: 150, category: 'cases', battle: true, hobbyPacks: 0 }),
  mini: product('Mini-Case', '4 Hobby Boxes', { energy: 4, coinAlt: 1500, category: 'cases', battle: false, hobbyPacks: 4 }),
  'mini-case': product('Mini-Case', '4 Hobby Boxes', { energy: 4, coinAlt: 1500, category: 'cases', battle: false, hobbyPacks: 4 }),
  full: product('Full Case', '8 Hobby Boxes', { gems: 70, category: 'cases', battle: false, hobbyPacks: 8 }),
  case: product('Full Case Break', '8 Hobby Boxes', { energy: 6, coinAlt: 2800, category: 'cases', battle: false, hobbyPacks: 8 }),
  club: product('Pick-Your-Club', 'Your Club · Hobby Box', { energy: 1, coinAlt: 500, category: 'cases', battle: true, hobbyPacks: 1 }),
  pyt: product('PYT Case Break', '1–3 Clubs · 4 Boxes', { energy: 4, coinAlt: 1500, category: 'cases', battle: true, hobbyPacks: 4 }),
  'mini-war': product('Mini-Case War', '4 Boxes vs 4', { energy: 4, coinAlt: 1600, category: 'cases', battle: true, hobbyPacks: 4 }),
  ko4: product('4-Player Knockout', 'Bracket vs three rivals', { energy: 3, coinAlt: 1200, category: 'cases', battle: false, hobbyPacks: 0 }),
  ko8: product('8-Player Knockout', 'Bracket vs seven rivals', { energy: 4, coinAlt: 1800, category: 'cases', battle: false, hobbyPacks: 0 }),
}

export function battleFormats() {
  return Object.entries(COSTS).filter(([, cost]) => cost.battle).map(([id]) => id)
}

const PACK_FORMATS = new Set(Object.keys(COSTS).filter((id) => id !== 'ko4' && id !== 'ko8'))

const MISSIONS = [
  { id: 'hobby', text: 'Open 2 Hobby Boxes', event: 'hobby', goal: 2, coins: 500, gems: 0 },
  { id: 'win', text: 'Win a pack battle', event: 'win', goal: 1, coins: 650, gems: 4 },
  { id: 'auto', text: 'Pull an autograph', event: 'auto', goal: 1, coins: 350, gems: 0 },
  { id: 'relic', text: 'Pull a relic', event: 'relic', goal: 1, coins: 320, gems: 0 },
  { id: 'emote', text: 'Send 3 battle emotes', event: 'emote', goal: 3, coins: 220, gems: 0 },
  { id: 'fuse', text: 'Fuse duplicate base cards', event: 'fuse', goal: 1, coins: 480, gems: 2 },
  { id: 'letter', text: 'Add a Nameplate letter', event: 'letter', goal: 1, coins: 420, gems: 2 },
  { id: 'streak', text: 'Reach a 2-win hot streak', event: 'streak', goal: 2, coins: 700, gems: 5 },
]

const ACHIEVEMENTS = [
  { id: 'first-rip', text: 'Opened the first case', coins: 200, gems: 0, test: (user) => user.packs >= 1 },
  { id: 'first-win', text: 'Won a pack battle', coins: 300, gems: 2, test: (user) => user.wins >= 1 },
  { id: 'emerald', text: 'Pulled a 1/1', coins: 1200, gems: 12, test: (_user, cards) => cards.some((card) => card.printRun === 1) },
  { id: 'grail', text: 'Found The Grail', coins: 2500, gems: 25, test: (_user, cards) => cards.some((card) => card.isGrail) },
  { id: 'book', text: 'Opened a book card', coins: 2000, gems: 20, test: (_user, cards) => cards.some((card) => card.isBook) },
  { id: 'goldbox', text: 'Hit a Museum Gold box', coins: 1500, gems: 15, test: (_user, cards) => cards.some((card) => card.flags?.museumGold) },
  { id: 'streak5', text: 'Hot streak of 5', coins: 800, gems: 8, test: (user) => user.best_streak >= 5 },
  { id: 'streak10', text: 'Hot streak of 10', coins: 2000, gems: 20, test: (user) => user.best_streak >= 10 },
  { id: 'base25', text: '25 base cards collected', coins: 400, gems: 0, test: (_user, cards) => uniqueBase(cards) >= 25 },
  { id: 'base50', text: '50 base cards collected', coins: 800, gems: 4, test: (_user, cards) => uniqueBase(cards) >= 50 },
  { id: 'base100', text: 'Base set complete', coins: 5000, gems: 40, test: (_user, cards) => uniqueBase(cards) >= 100 },
  { id: 'named', text: 'Spelled a Nameplate', coins: 1500, gems: 15, test: (user) => Object.keys(user.stats.nameplates || {}).length > 0 },
  { id: 'packs25', text: 'Opened 25 packs', coins: 700, gems: 5, test: (user) => user.packs >= 25 },
]

export const STORE = [
  { id: 'coins-pouch', name: 'Coin Pouch', detail: '2,500 Museum Coins', gems: 15, grant: { coins: 2500 } },
  { id: 'coins-case', name: 'Case of Coins', detail: '12,000 Museum Coins', gems: 60, grant: { coins: 12000 } },
  { id: 'hobby', name: 'Hobby Box', detail: 'Exactly 4 numbered · 4 base · 1 #d · 3 hits', coins: 400, open: 'hobby' },
  { id: 'hattrick', name: 'Hat-Trick Pack', detail: 'Relic · Auto · Auto Relic', coins: 750, open: 'hattrick' },
  { id: 'hattrick-box', name: 'Hat-Trick Box', detail: '3 Packs · Relic → Auto → Auto Relic', gems: 55, open: 'hattrick-box' },
  { id: 'starter', name: 'Starter Rip Pack', detail: '2 Base · 1 Chase', coins: 150, open: 'starter' },
  { id: 'vault', name: 'Single Vault Pack', detail: '2 Base · 1 Auto · 1 Relic', coins: 250, open: 'vault' },
  { id: 'autos', name: 'Autograph Mania Pack', detail: 'All Autos', coins: 900, open: 'autos' },
  { id: 'framed', name: 'Framed Masters Box', detail: 'Guaranteed Framed', coins: 1100, open: 'framed' },
  { id: 'nameplate', name: 'Nameplate Letter Pack', detail: 'Guaranteed Nameplate', coins: 650, open: 'nameplate' },
  { id: 'rookie', name: 'Rookie Spotlight', detail: 'Rookie Hits', coins: 650, open: 'rookie' },
  { id: 'relic', name: 'Relic Hunter', detail: 'Guaranteed Special Relic', coins: 900, open: 'relic' },
  { id: 'legends', name: 'Legends Vault', detail: 'Roll · Ink · Icons', coins: 1200, open: 'legends' },
  { id: 'duals', name: 'Dual & Triple Threat Pack', detail: 'Duals & Triples', coins: 1000, open: 'duals' },
  { id: 'emerald', name: 'Emerald Chase Pack', detail: 'Boosted /25 · /10 · /5 · 1/1', gems: 35, open: 'emerald' },
  { id: 'booklet', name: 'Booklet Hunt Box', detail: 'Booklet Hunt', gems: 75, open: 'booklet' },
  { id: 'god', name: 'Super VIP God Box', detail: 'Guaranteed /10 or Better', gems: 150, open: 'god' },
  { id: 'mini', name: 'Mini-Case', detail: '4 Hobby Boxes', coins: 1500, open: 'mini' },
  { id: 'full', name: 'Full Case', detail: '8 Hobby Boxes', gems: 70, open: 'full' },
  { id: 'jackpot', name: 'Museum Gold Chase', detail: '8 Autos · /7 + 1/1', gems: 100, open: 'jackpot' },
  { id: 'sleeve-obsidian', name: 'Obsidian Gold Case', detail: 'Display sleeve', coins: 0, sleeve: 'obsidian' },
  { id: 'sleeve-emerald', name: 'Emerald Vault Sleeve', detail: 'Display sleeve', coins: 350, sleeve: 'emerald' },
  { id: 'sleeve-sapphire', name: 'Royal Sapphire Sleeve', detail: 'Display sleeve', coins: 350, sleeve: 'sapphire' },
  { id: 'sleeve-crimson', name: 'Crimson Velvet Sleeve', detail: 'Display sleeve', coins: 350, sleeve: 'crimson' },
  { id: 'energy', name: 'Night at the Museum', detail: 'Refill daily energy', gems: 8, grant: { energy: 8 } },
  { id: 'vip', name: 'Museum VIP Pass', detail: 'Unlimited energy, gold sleeves, a daily Hat-Trick token', gems: 180, grant: { vip: true } },
  { id: 'gems-stack', name: 'Prestige Stack', detail: 'Sandbox gem bundle. No real money is charged.', sandbox: true, price: 'Preview $4.99', grant: { gems: 80 } },
  { id: 'gems-vault', name: 'Prestige Vault', detail: 'Sandbox gem bundle. No real money is charged.', sandbox: true, price: 'Preview $9.99', grant: { gems: 220 } },
  { id: 'gems-wing', name: 'Museum Wing', detail: 'Sandbox gem bundle. No real money is charged.', sandbox: true, price: 'Preview $24.99', grant: { gems: 600 } },
]

const SEEDS = [
  { id: 'seed-velvet', name: 'Velvet Case', best_pack: 4280, best_card: 1860, streak: 6, wins: 28 },
  { id: 'seed-emerald', name: 'Emerald Room', best_pack: 9120, best_card: 6400, streak: 4, wins: 19 },
  { id: 'seed-night', name: 'Night Gallery', best_pack: 3510, best_card: 990, streak: 3, wins: 14 },
  { id: 'seed-wax', name: 'Wax Seal', best_pack: 2740, best_card: 870, streak: 8, wins: 33 },
  { id: 'seed-marble', name: 'Marble Wing', best_pack: 6400, best_card: 4100, streak: 2, wins: 11 },
  { id: 'seed-frame', name: 'Gold Frame', best_pack: 5050, best_card: 2200, streak: 5, wins: 22 },
  { id: 'seed-quiet', name: 'Quiet Case', best_pack: 1980, best_card: 640, streak: 1, wins: 7 },
  { id: 'seed-north', name: 'North Vault', best_pack: 11240, best_card: 8800, streak: 3, wins: 16 },
]

export function fail(message, status = 400) {
  const error = new Error(message)
  error.status = status
  throw error
}

export function weights() {
  return sanitizeWeights(getWeights(DEFAULT_WEIGHTS))
}

export function publicUser(user, rows = listCards(user.id)) {
  const cards = rows.map((row) => row.card)
  ensureMissions(user)
  return {
    id: user.id,
    name: user.name,
    role: user.role,
    lab: user.role === 'owner' || user.role === 'dev',
    coins: user.coins,
    gems: user.gems,
    energy: user.vip ? null : user.energy,
    energyMax: user.vip ? null : 8,
    vip: Boolean(user.vip),
    streak: user.streak,
    bestStreak: user.best_streak,
    wins: user.wins,
    losses: user.losses,
    packs: user.packs,
    htTokens: user.ht_tokens,
    bestPack: user.best_pack,
    bestCard: user.best_card,
    highs: presentHighs(user),
    dailyReady: user.daily_claim !== today(),
    missions: user.stats.missions || [],
    achievements: user.stats.achievements || [],
    baseOwned: uniqueBase(cards),
    baseTotal: 100,
    dupes: duplicateRows(rows).length,
    previews: user.stats.previews || 0,
    sleeve: user.stats.sleeve || 'obsidian',
  }
}

export function stateFor(user) {
  const rows = listCards(user.id)
  return {
    user: publicUser(user, rows),
    nameplates: nameplateBoards(rows, user.stats.nameplates || {}),
    store: STORE,
    personas: Object.values(PERSONAS),
    costs: COSTS,
    clubs: clubList(),
    sleeves: SLEEVES,
    scoringModes: SCORING_MODES,
    product: '2025-26 Topps Museum Collection UEFA Club Competitions',
  }
}

export function rename(user, name) {
  const clean = String(name || '').trim()
  if (!/^[\p{L}\p{N} ]{2,18}$/u.test(clean)) fail('Use 2–18 letters for your gallery name')
  user.name = clean
  return saveUser(user)
}

export function claimDaily(user) {
  if (user.daily_claim === today()) fail('The night bonus is already on the desk')
  user.daily_claim = today()
  user.coins += 700
  user.gems += 2
  user.energy = user.vip ? 99 : Math.max(user.energy, 8)
  if (user.vip) user.ht_tokens += 1
  return saveUser(user)
}

export function claimMission(user, id) {
  ensureMissions(user)
  const mission = (user.stats.missions || []).find((item) => item.id === id)
  if (!mission) fail('That mission is not on today\'s card')
  if (mission.claimed) fail('Already claimed')
  if (mission.progress < mission.goal) fail('Still short of the goal')
  mission.claimed = true
  user.coins += mission.coins || 0
  user.gems += mission.gems || 0
  saveUser(user)
  return mission
}

function charge(user, format, { double = false, useToken = true } = {}) {
  const cost = COSTS[format]
  if (!cost) fail('Unknown pack')
  const spent = { energy: 0, coins: 0, gems: 0, token: 0, double: 0 }
  if (format === 'hattrick' && useToken && user.ht_tokens > 0) {
    user.ht_tokens -= 1
    spent.token = 1
  } else if (cost.coins && !cost.gems && !cost.energy) {
    if (user.coins < cost.coins) fail('Not enough Museum Coins')
    user.coins -= cost.coins
    spent.coins = cost.coins
  } else {
    if (cost.gems) {
      if (user.gems < cost.gems) fail('Not enough Prestige Gems')
      user.gems -= cost.gems
      spent.gems = cost.gems
    }
    const energyNeed = user.vip ? 0 : (cost.energy || 0)
    if (energyNeed) {
      if (user.energy >= energyNeed) {
        user.energy -= energyNeed
        spent.energy = energyNeed
      } else if (cost.coinAlt) {
        if (user.coins < cost.coinAlt) fail('Need energy or Museum Coins')
        user.coins -= cost.coinAlt
        spent.coins += cost.coinAlt
      } else fail('Not enough energy today')
    }
  }
  if (double) {
    if (user.coins < 800) fail('Double-or-Nothing needs 800 Museum Coins')
    user.coins -= 800
    spent.double = 800
    spent.coins += 800
  }
  return spent
}

function refund(user, spent = {}) {
  user.energy += spent.energy || 0
  user.coins += spent.coins || 0
  user.gems += spent.gems || 0
  user.ht_tokens += spent.token || 0
}

function labelRecords(records) {
  return records.map((record) => {
    if (record.kind === 'format') {
      return { ...record, label: `Best ${COSTS[record.format]?.label || record.format}` }
    }
    return record
  })
}

function rememberOpening(user, format, cards, score, previousPack, previousCard) {
  return labelRecords(applyHighs(user, {
    kind: 'opening',
    format,
    cards,
    score,
    previousPack,
    previousCard,
  }))
}

function cleanClub(club) {
  const value = String(club || '').slice(0, 80)
  if (!value) return null
  return clubList().includes(value) ? value : null
}

function openOpts(user, extra = {}) {
  const modifiers = normalizeModifiers({ ...(extra.modifiers || {}), ...extra })
  return pullOpts(user, { ...extra, modifiers, clubs: modifiers.clubs, club: cleanClub(extra.club) })
}

export function rip(user, format, opts = {}) {
  if (!PACK_FORMATS.has(format)) fail('Unknown pack')
  const modifiers = normalizeModifiers(opts || {})
  if (format === 'pyt' && modifiers.clubs.length < 1) fail('Pick 1–3 clubs before the break')
  charge(user, format)
  const previousPack = user.best_pack || 0
  const previousCard = user.best_card || 0
  const opening = openOpening(format, openOpts(user, { ...opts, modifiers, clubs: modifiers.clubs, club: opts.club }))
  const payout = soloPayout(opening)
  user.coins += payout.coins
  const absorbed = absorb(user, opening.cards, format, packCounts(format))
  const bonus = (absorbed.jackpots || []).flatMap((jackpot) => (jackpot.bonus ? [jackpot.bonus] : []))
  const records = rememberOpening(user, format, [...opening.cards, ...bonus], opening.score, previousPack, previousCard)
  saveUser(user)
  return { opening, payout, records, ...absorbed, user: publicUser(user) }
}

export function buy(user, id) {
  const item = STORE.find((entry) => entry.id === id)
  if (!item) fail('That piece is not in the case')
  if (item.grant?.vip && user.vip) fail('VIP Pass is already active')
  if (item.sandbox) {
    user.stats.previews = (user.stats.previews || 0) + 1
  } else if (item.gems) {
    if (user.gems < item.gems) fail('Not enough Prestige Gems')
    user.gems -= item.gems
  } else if (item.coins) {
    if (user.coins < item.coins) fail('Not enough Museum Coins')
    user.coins -= item.coins
  }
  if (item.grant?.coins) user.coins += item.grant.coins
  if (item.grant?.gems) user.gems += item.grant.gems
  if (item.grant?.energy) user.energy = user.vip ? 99 : Math.max(user.energy, item.grant.energy)
  if (item.grant?.vip) {
    user.vip = true
    user.energy = 99
    user.ht_tokens += 1
  }
  if (item.sleeve) user.stats.sleeve = item.sleeve
  let opening = null
  let absorbed = { jackpots: [], unlocked: [] }
  let payout = { coins: 0, gems: 0 }
  let records = []
  if (item.open) {
    const previousPack = user.best_pack || 0
    const previousCard = user.best_card || 0
    opening = openOpening(item.open, openOpts(user))
    payout = soloPayout(opening)
    user.coins += payout.coins
    absorbed = absorb(user, opening.cards, item.open, packCounts(item.open))
    const bonus = (absorbed.jackpots || []).flatMap((jackpot) => (jackpot.bonus ? [jackpot.bonus] : []))
    records = rememberOpening(user, item.open, [...opening.cards, ...bonus], opening.score, previousPack, previousCard)
  }
  saveUser(user)
  return { item: { id: item.id, sandbox: Boolean(item.sandbox), sleeve: item.sleeve || null }, opening, payout, records, ...absorbed, user: publicUser(user) }
}

function soloPayout(opening) {
  const coins = Math.min(360, 40 + Math.round(opening.score / 120))
  return { coins, gems: 0 }
}

function absorb(user, cards, source, counts) {
  const before = listCards(user.id)
  addCards(user.id, cards, source)
  user.packs += counts.packs || 1
  if (counts.hobby) bump(user, 'hobby', counts.hobby)
  for (const card of cards) {
    if (card.score.total > user.best_card) user.best_card = card.score.total
    if (card.signatureCount > 0 || card.category === 'auto' || card.category === 'auto-relic' || (card.isBook && card.signatureCount > 0)) bump(user, 'auto', 1)
    if (card.category === 'relic' || card.slot === 'relic' || card.swatchCount > 0) bump(user, 'relic', 1)
    if (card.letter) bump(user, 'letter', 1)
  }
  const jackpots = settleNameplates(user, before, cards)
  const rows = listCards(user.id)
  const unlocked = grantAchievements(user, rows.map((row) => row.card))
  return { jackpots, unlocked }
}

function settleNameplates(user, beforeRows, freshCards) {
  const claimed = user.stats.nameplates || {}
  const before = nameplateBoards(beforeRows, claimed)
  const preview = beforeRows.map((row) => row.card).concat(freshCards)
  const after = nameplateBoards(preview.map((card) => ({ card })), claimed)
  const jackpots = []
  for (const board of after) {
    const prev = before.find((item) => item.code === board.code)
    if (!board.complete || prev?.complete || claimed[normName(board.name)]) continue
    claimed[normName(board.name)] = true
    user.stats.nameplates = claimed
    user.coins += 3000
    user.gems += 30
    const bonus = bonusCard(board.name)
    if (bonus) addCards(user.id, [bonus], 'nameplate-jackpot')
    jackpots.push({ player: board.name, coins: 3000, gems: 30, bonus })
    bump(user, 'letter', 0)
  }
  return jackpots
}

function bonusCard(name) {
  const table = weights()
  const rng = Math.random
  return makeForPlayer('framed-auto', 'base', name, rng, table)
    || makeForPlayer('meaningful', 'gold', name, rng, table)
    || makeForPlayer('base', 'gold', name, rng, table)
}

export function fuse(user, mode) {
  const rows = listCards(user.id)
  const extras = duplicateRows(rows)
  const need = mode === 'pack' ? 10 : 5
  if (extras.length < need) fail(`Need ${need} duplicate base cards. You have ${extras.length}.`)
  const burn = extras.slice(0, need)
  deleteCards(burn.map((row) => row.id))
  bump(user, 'fuse', 1)
  const table = weights()
  const previousPack = user.best_pack || 0
  const previousCard = user.best_card || 0
  const result = mode === 'pack'
    ? openOpening('hobby', pullOpts(user, { weights: table }))
    : (() => {
      const card = fusionParallel(Math.random, table)
      return { id: card.uid, format: 'fusion', packs: [[card]], cards: [card], score: card.score.total, jackpot: false, theme: null }
    })()
  const absorbed = absorb(user, result.cards, 'fusion', { packs: mode === 'pack' ? 1 : 0, hobby: mode === 'pack' ? 1 : 0 })
  const records = rememberOpening(user, result.format || 'fusion', result.cards, result.score, previousPack, previousCard)
  saveUser(user)
  return { burned: burn.length, opening: result, records, ...absorbed, user: publicUser(user) }
}

export function createAiBattle(user, body = {}) {
  const persona = body.persona || 'gallery'
  const format = body.format || 'hobby'
  if (!PERSONAS[persona]) fail('Unknown rival')
  if (!COSTS[format]?.battle) fail('That battle format is not on the floor')
  const modifiers = normalizeModifiers(body)
  if (format === 'pyt' && modifiers.clubs.length < 1) fail('Pick 1–3 clubs before the break')
  const spent = charge(user, format, { double: modifiers.double })
  const table = weights()
  const scoreMods = { ...modifiers }
  const picked = format === 'club' ? cleanClub(body.club) : null
  let youCards
  let oppCards
  let oppClubs = []
  let packCuts = []
  if (format === 'pyt') {
    oppClubs = pickClubs(modifiers.clubs)
    const shared = openOpening('mini-case', pullOpts(user, { weights: table, modifiers: { ...scoreMods, clubs: [] }, persona: 'gallery' }))
    youCards = rescoreCards(structuredClone(shared.cards), table, { ...scoreMods, clubs: modifiers.clubs })
    oppCards = structuredClone(youCards)
    for (const card of oppCards) card.uid = randomId()
    rescoreCards(oppCards, table, { ...scoreMods, clubs: oppClubs })
    packCuts = cuts(shared.packs)
  } else {
    const you = openOpening(format, pullOpts(user, { weights: table, modifiers: scoreMods, persona: 'gallery', club: picked }))
    const opp = openOpening(format, { weights: table, modifiers: scoreMods, persona })
    youCards = you.cards
    oppCards = opp.cards
    packCuts = cuts(you.packs)
  }
  const id = randomId()
  const payload = {
    persona,
    oppName: PERSONAS[persona].name,
    oppTitle: PERSONAS[persona].title,
    oppMark: PERSONAS[persona].mark,
    format,
    modifier: modifiers,
    yourClubs: modifiers.clubs,
    oppClubs,
    you: youCards,
    opp: oppCards,
    cuts: packCuts,
    reveal: 0,
    mainLength: youCards.length,
    phase: 'rip',
    suddenRound: 0,
    forcedSudden: false,
    streak: user.streak,
    bonus: 0,
    bonusApplied: false,
    reaction: 'The seal is still warm.',
    emotes: [],
    spent,
    result: null,
  }
  if (payload.you.length !== payload.opp.length) {
    const size = Math.min(payload.you.length, payload.opp.length)
    payload.you = payload.you.slice(0, size)
    payload.opp = payload.opp.slice(0, size)
    payload.mainLength = size
  }
  insertBattle({
    id, user_id: user.id, status: 'live', result: null, your_score: 0, opp_score: 0,
    created_at: new Date().toISOString(), payload,
  })
  saveUser(user)
  return { battle: battleView(payload, id), user: publicUser(user) }
}

export function nextBattle(user, id) {
  const row = ownBattle(user, id)
  const battle = row.payload
  if (battle.phase === 'done') fail('This battle is already framed')
  if (battle.reveal >= battle.you.length) fail('Call the buzzer')
  const index = battle.reveal
  battle.reveal += 1
  const yourCard = battle.you[index]
  const oppCard = battle.opp[index]
  const scores = battleScores(battle)
  battle.reaction = reaction(battle.persona, scores.your, scores.opp, yourCard, oppCard)
  const finalMain = battle.phase !== 'sudden' && battle.reveal === battle.mainLength
  saveBattle(row)
  return {
    yourCard,
    oppCard,
    finalMain,
    nextIsFinal: battle.phase !== 'sudden' && battle.reveal === battle.mainLength - 1,
    battle: battleView(battle, row.id),
  }
}

export function closeBattle(user, id) {
  const row = ownBattle(user, id)
  const battle = row.payload
  if (battle.phase === 'done') return { battle: battleView(battle, row.id), user: publicUser(user) }
  if (battle.reveal < battle.you.length) fail('Cards are still face down')
  const table = weights()
  const mods = battle.modifier || {}
  if (!battle.bonusApplied) {
    const main = sum(battle.you.slice(0, battle.mainLength))
    battle.bonus = streakBonus(main, battle.streak, table)
    battle.bonusApplied = true
  }
  const your = sum(battle.you) + battle.bonus
  const opp = sum(battle.opp)
  if (mods.suddenAlways && !battle.forcedSudden) {
    battle.forcedSudden = true
    battle.suddenRound += 1
    battle.phase = 'sudden'
    battle.you.push(suddenCard(Math.random, 'gallery', table, mods))
    battle.opp.push(suddenCard(Math.random, battle.persona, table, mods))
    battle.reaction = 'Sudden death is on. One more card, no matter the score.'
    saveBattle(row)
    return { sudden: true, battle: battleView(battle, row.id), user: publicUser(user) }
  }
  if (your === opp && battle.suddenRound < 3) {
    battle.suddenRound += 1
    battle.phase = 'sudden'
    battle.you.push(suddenCard(Math.random, 'gallery', table, mods))
    battle.opp.push(suddenCard(Math.random, battle.persona, table, mods))
    battle.reaction = 'Sudden death. One card, then the lights.'
    saveBattle(row)
    return { sudden: true, battle: battleView(battle, row.id), user: publicUser(user) }
  }
  const result = your === opp ? 'draw' : your > opp ? 'win' : 'loss'
  const previousPack = user.best_pack || 0
  const previousCard = user.best_card || 0
  const packScore = sum(battle.you.slice(0, battle.mainLength))
  const records = labelRecords([
    ...rememberOpening(user, battle.format, battle.you, packScore, previousPack, previousCard),
    ...finishUser(user, result),
    ...applyHighs(user, { kind: 'battle', score: your, opp, format: battle.format, oppName: battle.oppName, result }),
  ])
  const absorbed = absorb(user, battle.you, 'battle', packCounts(battle.format))
  const payout = battlePayout(user, result, battle, your)
  user.coins += payout.coins
  user.gems += payout.gems
  battle.result = result
  battle.phase = 'done'
  row.status = 'done'
  row.result = result
  row.your_score = your
  row.opp_score = opp
  saveBattle(row)
  saveUser(user)
  return { sudden: false, result, payout, records, ...absorbed, battle: battleView(battle, row.id), user: publicUser(user) }
}

function finishUser(user, result) {
  const records = []
  if (result === 'win') {
    const previous = Math.max(user.best_streak || 0, Number(user.stats?.highs?.streak) || 0)
    user.wins += 1
    user.streak += 1
    if (user.streak > user.best_streak) user.best_streak = user.streak
    records.push(...applyHighs(user, { kind: 'streak', score: user.streak, previous }))
    bump(user, 'win', 1)
  } else if (result === 'loss') {
    user.losses += 1
    user.streak = 0
  }
  bump(user, 'streak', 0)
  const mission = (user.stats.missions || []).find((item) => item.event === 'streak')
  if (mission) mission.progress = Math.max(mission.progress, user.streak)
  return records
}

function battlePayout(user, result, battle, score) {
  if (result === 'draw') {
    if (battle.modifier.double) user.coins += 800
    return { coins: 40, gems: 0 }
  }
  if (result === 'loss') return { coins: 25, gems: 0 }
  let coins = 220 + Math.round(score / 90)
  const rate = Math.min(weights().streak.cap, user.streak * weights().streak.perWin)
  coins = Math.round(coins * (1 + rate))
  if (battle.format === 'bo3' || battle.format === 'showdown') coins += 200
  if (battle.format === 'mini-war' || battle.format === 'pyt') coins += 480
  if (battle.format === 'ko4') coins += 350
  if (battle.format === 'ko8') coins += 700
  if (battle.format === 'wager') coins += 180
  let gems = battle.format === 'wager' ? 45 : 0
  if (battle.modifier.double) coins += 1600
  return { coins, gems }
}

export function emoteBattle(user, id, emoji) {
  const row = ownBattle(user, id)
  const allowed = ['🔥', '😱', '💀', '👑']
  if (!allowed.includes(emoji)) fail('Unknown emote')
  const reply = aiReply(row.payload, emoji)
  row.payload.emotes.push({ side: 'you', emoji, at: Date.now() }, { side: 'opp', emoji: reply, at: Date.now() + 1 })
  row.payload.emotes = row.payload.emotes.slice(-8)
  bump(user, 'emote', 1)
  saveBattle(row)
  saveUser(user)
  return { emoji, reply, battle: battleView(row.payload, row.id), user: publicUser(user) }
}

export function readBattle(user, id) {
  const row = ownBattle(user, id)
  return battleView(row.payload, row.id)
}

function ownBattle(user, id) {
  const row = getBattle(id)
  if (!row || row.user_id !== user.id) fail('Battle not found', 404)
  return row
}

function battleView(battle, id) {
  const scores = battleScores(battle)
  return {
    id,
    format: battle.format,
    persona: battle.persona,
    oppName: battle.oppName,
    oppTitle: battle.oppTitle,
    modifier: battle.modifier,
    yourClubs: battle.yourClubs || [],
    oppClubs: battle.oppClubs || [],
    oppMark: battle.oppMark || PERSONAS[battle.persona]?.mark || 'AI',
    phase: battle.phase,
    reveal: battle.reveal,
    total: battle.you.length,
    mainLength: battle.mainLength,
    cuts: battle.cuts,
    suddenRound: battle.suddenRound,
    yourScore: scores.your,
    oppScore: scores.opp,
    bonus: battle.bonusApplied ? battle.bonus : 0,
    streak: battle.streak,
    result: battle.result,
    reaction: battle.reaction,
    emotes: battle.emotes || [],
    yourCards: battle.you.slice(0, battle.reveal),
    oppCards: battle.opp.slice(0, battle.reveal),
  }
}

function battleScores(battle) {
  const your = sum(battle.you.slice(0, battle.reveal)) + (battle.bonusApplied ? battle.bonus : 0)
  const opp = sum(battle.opp.slice(0, battle.reveal))
  return { your, opp }
}

export function history(user) {
  return listBattles(user.id).map((row) => ({
    id: row.id,
    result: row.result,
    yourScore: row.yourScore,
    oppScore: row.oppScore,
    createdAt: row.createdAt,
    format: row.payload.format,
    oppName: row.payload.oppName,
    persona: row.payload.persona,
  }))
}

export function leaderboard() {
  const people = leaderUsers().map((row) => ({
    id: row.id, name: row.name, bestPack: row.best_pack, bestCard: row.best_card, streak: row.best_streak, wins: row.wins, seed: false,
  }))
  const seeds = listSeeds().map((row) => ({
    id: row.id, name: row.name, bestPack: row.best_pack, bestCard: row.best_card, streak: row.streak, wins: row.wins, seed: true,
  }))
  const all = [...people, ...seeds]
  const take = (key) => [...all].sort((a, b) => b[key] - a[key]).slice(0, 10)
  return { packs: take('bestPack'), cards: take('bestCard'), streaks: take('streak'), wins: take('wins') }
}

export function createRoom(user, body = {}) {
  const format = body.format || 'hobby'
  if (!COSTS[format]?.battle) fail('That format is not on the floor')
  const modifiers = normalizeModifiers(body)
  const room = {
    id: randomId(),
    code: roomCode(),
    status: 'lobby',
    listed: body.listed !== false,
    createdAt: new Date().toISOString(),
    phase: 'lobby',
    format,
    club: cleanClub(body.club),
    modifier: modifiers,
    hostId: user.id,
    suddenRound: 0,
    winnerIds: [],
    rewarded: false,
    players: {
      [user.id]: playerShell(user),
    },
  }
  insertRoom(room)
  return projectRoom(room, user.id)
}

export function joinRoom(user, code) {
  const room = getRoomByCode(String(code || '').trim())
  if (!room) fail('No gallery under that code', 404)
  if (room.phase !== 'lobby') fail('That battle already started')
  if (!room.players[user.id] && Object.keys(room.players).length >= 4) fail('This room is full')
  if (!room.players[user.id]) room.players[user.id] = playerShell(user)
  else room.players[user.id].name = user.name
  saveRoom(room)
  return projectRoom(room, user.id)
}

export function readyRoom(user, id) {
  const room = requireRoom(id)
  const player = room.players[user.id]
  if (!player) fail('You are not in this room', 403)
  if (room.phase !== 'lobby') fail('The battle already started')
  if (player.ready) {
    refund(user, player.spent)
    player.ready = false
    player.spent = null
    saveUser(user)
    saveRoom(room)
    return { room: projectRoom(room, user.id), user: publicUser(user) }
  }
  const population = Object.keys(room.players).length
  if (population < 2) fail('Wait for a rival before readying up')
  player.spent = charge(user, room.format, { double: room.modifier.double })
  player.ready = true
  player.streak = user.streak
  saveUser(user)
  const players = Object.values(room.players)
  if (players.length >= 2 && players.every((item) => item.ready)) startRoom(room)
  saveRoom(room)
  return { room: projectRoom(room, user.id), user: publicUser(user) }
}

export function advanceRoom(user, id) {
  return transaction(() => {
    const room = requireRoom(id)
    const player = room.players[user.id]
    if (!player) fail('You are not in this room', 403)
    if (room.phase !== 'live' && room.phase !== 'sudden') fail('The room is not ripping')
    if (player.reveal >= player.cards.length) fail('You are caught up')
    const card = player.cards[player.reveal]
    player.reveal += 1
    const resolution = maybeResolve(room)
    let payout = null
    let jackpots = []
    let unlocked = []
    let records = []
    if (resolution?.done) {
      const paid = payRoom(room)
      payout = paid[user.id]?.payout || null
      jackpots = paid[user.id]?.jackpots || []
      unlocked = paid[user.id]?.unlocked || []
      records = paid[user.id]?.records || []
    }
    saveRoom(room)
    return { card, resolution, payout, records, jackpots, unlocked, room: projectRoom(room, user.id), user: publicUser(getUser(user.id)) }
  })
}

export function emoteRoom(user, id, emoji) {
  const room = requireRoom(id)
  const player = room.players[user.id]
  if (!player) fail('You are not in this room', 403)
  if (!['🔥', '😱', '💀', '👑'].includes(emoji)) fail('Unknown emote')
  player.emote = { emoji, at: Date.now(), id: randomId() }
  bump(user, 'emote', 1)
  saveUser(user)
  saveRoom(room)
  return { room: projectRoom(room, user.id), user: publicUser(user) }
}

export function leaveRoom(user, id) {
  const room = requireRoom(id)
  const player = room.players[user.id]
  if (!player) fail('You are not in this room', 403)
  if (room.phase === 'lobby') {
    if (player.spent) refund(user, player.spent)
    delete room.players[user.id]
    saveUser(user)
    if (!Object.keys(room.players).length) {
      deleteRoom(room.id)
      return { room: null, user: publicUser(user) }
    }
    if (room.hostId === user.id) room.hostId = Object.keys(room.players)[0]
    saveRoom(room)
    return { room: projectRoom(room, user.id), user: publicUser(user) }
  }
  player.forfeit = true
  const active = Object.values(room.players).filter((item) => !item.forfeit)
  if (active.length <= 1) {
    room.phase = 'done'
    room.status = 'done'
    room.winnerIds = active.map((item) => item.id)
    payRoom(room)
  }
  saveRoom(room)
  const fresh = getUser(user.id)
  fresh.streak = 0
  fresh.losses += 1
  saveUser(fresh)
  return { room: projectRoom(getRoomById(room.id), user.id), user: publicUser(fresh) }
}

export function openRooms() {
  return listOpenRooms().map((room) => ({
    id: room.id,
    code: room.code,
    format: room.format,
    modifier: room.modifier,
    host: room.players[room.hostId]?.name || 'Curator',
    players: Object.keys(room.players).length,
  }))
}

export function readRoom(user, id) {
  const room = requireRoom(id)
  if (!room.players[user.id]) fail('You are not in this room', 403)
  return projectRoom(room, user.id)
}

function startRoom(room) {
  const table = weights()
  const modifiers = normalizeModifiers(room.modifier || {})
  for (const player of Object.values(room.players)) {
    const opening = openOpening(room.format, pullOpts(getUser(player.id), { weights: table, modifiers, persona: 'gallery', club: room.club }))
    player.cards = opening.cards
    player.reveal = 0
    player.mainLength = opening.cards.length
    player.bonus = 0
    player.bonusApplied = false
  }
  const size = Math.min(...Object.values(room.players).map((player) => player.cards.length))
  for (const player of Object.values(room.players)) {
    player.cards = player.cards.slice(0, size)
    player.mainLength = size
  }
  room.phase = 'live'
  room.status = 'live'
  room.cuts = cuts(chunk(Object.values(room.players)[0].cards, room.format))
}

function maybeResolve(room) {
  if (room.phase !== 'live' && room.phase !== 'sudden') return null
  const players = Object.values(room.players).filter((player) => !player.forfeit)
  if (!players.length || players.some((player) => player.reveal < player.cards.length)) return null
  const table = weights()
  for (const player of players) {
    if (!player.bonusApplied) {
      player.bonus = streakBonus(sum(player.cards.slice(0, player.mainLength)), player.streak, table)
      player.bonusApplied = true
    }
  }
  const scored = players.map((player) => ({ player, score: sum(player.cards.slice(0, player.reveal)) + player.bonus }))
  const top = Math.max(...scored.map((item) => item.score))
  const leaders = scored.filter((item) => item.score === top)
  const mods = normalizeModifiers(room.modifier || {})
  if (mods.suddenAlways && !room.forcedSudden) {
    room.forcedSudden = true
    room.suddenRound += 1
    room.phase = 'sudden'
    for (const player of players) player.cards.push(suddenCard(Math.random, 'gallery', table, mods))
    return { sudden: true, round: room.suddenRound }
  }
  if (leaders.length > 1 && room.suddenRound < 3) {
    room.suddenRound += 1
    room.phase = 'sudden'
    for (const { player } of leaders) {
      player.cards.push(suddenCard(Math.random, 'gallery', table, mods))
    }
    return { sudden: true, round: room.suddenRound }
  }
  room.phase = 'done'
  room.status = 'done'
  room.winnerIds = leaders.map((item) => item.player.id)
  return { done: true, draw: leaders.length > 1, winnerIds: room.winnerIds }
}

function payRoom(room) {
  if (room.rewarded) return {}
  room.rewarded = true
  const payouts = {}
  const draw = room.winnerIds.length !== 1
  for (const player of Object.values(room.players)) {
    const fresh = getUser(player.id)
    if (!fresh || player.forfeit) continue
    const won = !draw && room.winnerIds[0] === player.id
    const result = draw ? 'draw' : won ? 'win' : 'loss'
    const previousPack = fresh.best_pack || 0
    const previousCard = fresh.best_card || 0
    const score = sum((player.cards || []).slice(0, player.reveal)) + (player.bonus || 0)
    const packScore = sum((player.cards || []).slice(0, player.mainLength || 0))
    const opp = Math.max(0, ...Object.values(room.players).filter((other) => other.id !== player.id && !other.forfeit).map((other) => sum((other.cards || []).slice(0, other.reveal)) + (other.bonus || 0)))
    const records = labelRecords([
      ...rememberOpening(fresh, room.format, player.cards || [], packScore, previousPack, previousCard),
      ...finishUser(fresh, result),
      ...applyHighs(fresh, { kind: 'battle', score, opp, format: room.format, oppName: 'Room', result }),
    ])
    const payout = battlePayout(fresh, result, { format: room.format, modifier: room.modifier }, score)
    fresh.coins += payout.coins
    fresh.gems += payout.gems
    const absorbed = absorb(fresh, player.cards || [], 'room', packCounts(room.format))
    saveUser(fresh)
    payouts[player.id] = { result, payout, score, records, jackpots: absorbed.jackpots, unlocked: absorbed.unlocked }
  }
  return payouts
}

function pullOpts(user, extra = {}) {
  const ownedByPlayer = {}
  if (user?.id) {
    for (const row of listCards(user.id)) {
      const card = row.card
      if (card.subsetKey !== 'nameplate' || !card.letter) continue
      const key = normName(card.subjects[0].name)
      ownedByPlayer[key] = ownedByPlayer[key] || []
      if (!ownedByPlayer[key].includes(card.letter)) ownedByPlayer[key].push(card.letter)
    }
  }
  return { weights: weights(), persona: 'gallery', ownedByPlayer, ...extra }
}

function projectRoom(room, userId) {
  const players = Object.values(room.players).map((player) => {
    const revealed = (player.cards || []).slice(0, player.reveal || 0)
    return {
      id: player.id,
      name: player.name,
      ready: player.ready,
      you: player.id === userId,
      host: player.id === room.hostId,
      reveal: player.reveal || 0,
      total: (player.cards || []).length,
      score: sum(revealed) + (player.bonusApplied ? player.bonus : 0),
      bonus: player.bonusApplied ? player.bonus : 0,
      streak: player.streak || 0,
      emote: player.emote || null,
      forfeit: Boolean(player.forfeit),
      cards: revealed,
    }
  })
  return {
    id: room.id,
    code: room.code,
    status: room.status,
    phase: room.phase,
    format: room.format,
    modifier: room.modifier,
    listed: room.listed,
    suddenRound: room.suddenRound || 0,
    winnerIds: room.winnerIds || [],
    cuts: room.cuts || [],
    players,
  }
}

function playerShell(user) {
  return {
    id: user.id,
    name: user.name,
    ready: false,
    spent: null,
    cards: [],
    reveal: 0,
    mainLength: 0,
    streak: user.streak,
    bonus: 0,
    bonusApplied: false,
    emote: null,
    forfeit: false,
  }
}

function requireRoom(id) {
  const room = getRoomById(id)
  if (!room) fail('Room not found', 404)
  return room
}

export function vault(user) {
  return listCards(user.id).map((row) => ({ ...row.card, source: row.source, pulledAt: row.createdAt }))
}

export function guide() {
  const table = weights()
  return { weights: table, sections: guideSections(table) }
}

export function odds() {
  return oddsReport()
}

export function labCatalog() {
  return {
    presets: SPAWN_PRESETS,
    subsets: subsetCatalog(),
    spawnFormats: Object.keys(COSTS).filter((id) => id !== 'ko4' && id !== 'ko8'),
    scoringModes: SCORING_MODES,
  }
}

export function updateScoring(input) {
  const next = sanitizeWeights(input)
  saveWeights(next)
  return next
}

export function savePreset(name, input) {
  const clean = String(name || '').trim()
  if (clean.length < 2 || clean.length > 32) fail('Name the preset in 2–32 characters')
  const preset = { id: randomId(), name: clean, weights: sanitizeWeights(input || weights()), createdAt: new Date().toISOString() }
  insertPreset(preset)
  return preset
}

export function applyPreset(id) {
  if (id === 'custom') return weights()
  const builtin = presetWeights(id)
  if (builtin) {
    saveWeights(builtin)
    return builtin
  }
  const preset = getPreset(id)
  if (!preset) fail('Preset not found', 404)
  saveWeights(preset.weights)
  return preset.weights
}

export function presets() {
  return [
    ...SCORING_MODES.filter((mode) => mode.id !== 'custom').map((mode) => ({
      id: mode.id,
      name: mode.name,
      builtin: true,
      weights: presetWeights(mode.id),
    })),
    ...listPresets(),
  ]
}

export function rescore(user) {
  const table = weights()
  const rows = listCards(user.id)
  let best = 0
  for (const row of rows) {
    row.card.score = scoreCard(row.card, table, row.card.score?.modifiers || {})
    if (row.card.score.total > best) best = row.card.score.total
    updateCard(row.id, row.card)
  }
  user.best_card = Math.max(user.best_card, best)
  saveUser(user)
  return { updated: rows.length, user: publicUser(user) }
}

export function grant(user, body) {
  if (body.coins) user.coins = Math.max(0, user.coins + Number(body.coins || 0))
  if (body.gems) user.gems = Math.max(0, user.gems + Number(body.gems || 0))
  if (body.energy != null && !user.vip) user.energy = Math.max(0, Math.min(30, user.energy + Number(body.energy || 0)))
  if (body.vip != null) {
    user.vip = Boolean(body.vip)
    if (user.vip) user.energy = 99
  }
  if (body.tokens) user.ht_tokens = Math.max(0, user.ht_tokens + Number(body.tokens || 0))
  saveUser(user)
  return publicUser(user)
}

export function spawn(user, spec) {
  const previousPack = user.best_pack || 0
  const previousCard = user.best_card || 0
  const opening = spawnOpening(spec, pullOpts(user, { noJackpot: spec.pack !== 'jackpot' && spec.pack !== 'wager', club: cleanClub(spec.club) }))
  const absorbed = absorb(user, opening.cards, 'lab', { packs: opening.packs.length, hobby: COSTS[opening.format]?.hobbyPacks || 0 })
  const records = rememberOpening(user, opening.format, opening.cards, opening.score, previousPack, previousCard)
  saveUser(user)
  return { opening, records, ...absorbed, user: publicUser(user) }
}

export function reset(user) {
  const fresh = {
    coins: 6500, gems: 80, energy: 8, energy_day: today(), vip: false, streak: 0, best_streak: 0,
    wins: 0, losses: 0, packs: 0, ht_tokens: 0, best_pack: 0, best_card: 0, daily_claim: null,
    stats: { achievements: [], nameplates: {}, missions: [], missionDay: null, previews: 0 },
  }
  const saved = resetUser(user, fresh)
  return publicUser(saved)
}

export function seedBoard() {
  replaceSeeds(SEEDS)
  return leaderboard()
}

function ensureMissions(user) {
  const day = today()
  if (user.stats.missionDay === day && user.stats.missions?.length === 3) return
  let hash = 2166136261
  const seed = `${day}:${user.id}`
  for (const char of seed) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0
  const pool = [...MISSIONS]
  const items = []
  while (items.length < 3 && pool.length) {
    hash = Math.imul(hash ^ 0x9e3779b9, 0x85ebca6b) >>> 0
    items.push({ ...pool.splice(hash % pool.length, 1)[0], progress: 0, claimed: false })
  }
  user.stats.missionDay = day
  user.stats.missions = items
  saveUser(user)
}

function bump(user, event, amount) {
  ensureMissions(user)
  if (event === 'streak') return
  for (const mission of user.stats.missions || []) {
    if (mission.event === event) mission.progress = Math.min(mission.goal, mission.progress + amount)
  }
}

function grantAchievements(user, cards) {
  const have = new Set(user.stats.achievements || [])
  const unlocked = []
  for (const achievement of ACHIEVEMENTS) {
    if (have.has(achievement.id)) continue
    if (!achievement.test(user, cards)) continue
    have.add(achievement.id)
    user.coins += achievement.coins
    user.gems += achievement.gems
    unlocked.push({ id: achievement.id, text: achievement.text, coins: achievement.coins, gems: achievement.gems })
  }
  user.stats.achievements = [...have]
  return unlocked
}

export function nameplateView(user) {
  return nameplateBoards(listCards(user.id), user.stats.nameplates || {})
}

function nameplateBoards(rows, claimed) {
  return nameplatePlayers().map((player) => {
    const have = new Set()
    for (const row of rows) {
      const card = row.card
      if (!card || card.subsetKey !== 'nameplate' || !card.letter) continue
      if (normName(card.subjects[0].name) !== normName(player.name)) continue
      have.add(card.letter)
    }
    return {
      ...player,
      have: player.letters.filter((letter) => have.has(letter)),
      missing: player.letters.filter((letter) => !have.has(letter)),
      complete: player.letters.every((letter) => have.has(letter)),
      claimed: Boolean(claimed[normName(player.name)]),
      spell: spellName(player.name, have),
    }
  })
}

function duplicateRows(rows) {
  const groups = new Map()
  for (const row of rows) {
    const card = row.card
    if (card.subsetKey !== 'base' || card.printRun) continue
    const list = groups.get(card.code) || []
    list.push(row)
    groups.set(card.code, list)
  }
  const extras = []
  for (const list of groups.values()) extras.push(...list.slice(1))
  return extras.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

function uniqueBase(cards) {
  const codes = new Set()
  for (const card of cards) if (card.subsetKey === 'base' && !card.printRun) codes.add(card.code)
  return codes.size
}

function reaction(persona, your, opp, yours, theirs) {
  const swing = (theirs?.score?.total || 0) - (yours?.score?.total || 0)
  if (theirs?.isGrail || yours?.isGrail) return 'The Grail is in the room. Nobody is talking.'
  if (yours?.printRun === 1 || theirs?.printRun === 1) return 'A one-of-one. The case just paid rent.'
  if (persona === 'rookie') {
    if (swing > 80) return 'Oh. Oh that one is loud.'
    if (your > opp) return 'I think yours is better. I think.'
    return 'Is the serial supposed to be that low?'
  }
  if (persona === 'highroller') {
    if (opp > your) return 'I buy walls, not singles. This still feels good.'
    return 'Finally, a card with a pulse.'
  }
  if (persona === 'casebreaker') {
    if (opp > your) return 'That is a case hit wearing a hobby wrapper.'
    return 'You just paid for the rest of the case.'
  }
  if (persona === 'prodigy') {
    if (yours?.rookie || theirs?.rookie) return 'Leave the veterans in the binder. This is a rookie table.'
    return 'Call me when the RC badge shows up.'
  }
  if (persona === 'archivist') {
    if ((theirs?.swatchCount || 0) > 0 || (yours?.swatchCount || 0) > 0) return 'The fabric is the story. The name is just the label.'
    return 'I was hoping for a collar, not another base card.'
  }
  if (persona === 'vaultkeeper') {
    if ((theirs?.printRun && theirs.printRun <= 10) || (yours?.printRun && yours.printRun <= 10)) return 'Write the serial down. The vault remembers.'
    return 'Unnumbered. It can wait on the shelf.'
  }
  if (persona === 'auctioneer') {
    if (opp > your) return 'Going once. That card just found its price.'
    return 'I would not bid what you just pulled. I would bid more.'
  }
  if (your > opp + 150) return 'The east wall is yours, for now.'
  if (opp > your + 150) return 'Hang that one. The rest can wait.'
  return 'Still anyone\'s gallery.'
}

function aiReply(battle, emoji) {
  const scores = battleScores(battle)
  if (emoji === '👑') return scores.opp >= scores.your ? '👑' : '😱'
  if (emoji === '💀') return scores.your >= scores.opp ? '🔥' : '💀'
  if (emoji === '😱') return '🔥'
  return scores.opp > scores.your ? '👑' : '😱'
}

function cuts(packs) {
  const marks = []
  let cursor = 0
  for (const pack of packs) {
    cursor += pack.length
    marks.push(cursor)
  }
  return marks
}

function chunk(cards, format) {
  const size = format === 'showdown' || format === 'hattrick' || format === 'hattrick-box' ? 3 : ['bo3', 'mini-war', 'mini-case', 'pyt', 'case', 'mini', 'full', 'hobby', 'wager', 'club'].includes(format) ? 8 : 0
  if (!size || cards.length <= size) return [cards]
  const packs = []
  for (let i = 0; i < cards.length; i += size) packs.push(cards.slice(i, i + size))
  return packs
}

function pickClubs(avoid = []) {
  const all = clubList()
  const pool = all.filter((club) => !avoid.includes(club))
  const bag = [...(pool.length ? pool : all)]
  const count = Math.min(bag.length, 1 + Math.floor(Math.random() * 3))
  const picked = []
  while (picked.length < count && bag.length) picked.push(bag.splice(Math.floor(Math.random() * bag.length), 1)[0])
  return picked
}

export function simPair(user, body = {}) {
  void user
  const format = ['hobby', 'hattrick', 'bo3'].includes(body.format) ? body.format : 'hobby'
  const persona = PERSONAS[body.persona] ? body.persona : 'gallery'
  const modifiers = normalizeModifiers(body)
  const table = weights()
  const you = openOpening(format, { weights: table, modifiers, persona: 'gallery' })
  const opp = openOpening(format, { weights: table, modifiers, persona })
  const best = (opening) => [...opening.cards].sort((a, b) => b.score.total - a.score.total)[0]
  const brief = (card) => card && ({
    title: card.title,
    subsetName: card.subsetName,
    parallel: card.parallel,
    serial: card.serial,
    total: card.score.total,
    printRun: card.printRun,
    isGrail: card.isGrail,
    isBook: card.isBook,
  })
  return { yourScore: you.score, oppScore: opp.score, yourBest: brief(best(you)), oppBest: brief(best(opp)), persona }
}

export function awardTournament(user, body = {}) {
  const format = body.format === 'ko8' ? 'ko8' : 'ko4'
  const reached = Math.max(0, Math.min(format === 'ko8' ? 3 : 2, Number(body.roundReached) || 0))
  const champion = Boolean(body.champion)
  const result = champion ? 'win' : 'loss'
  const records = labelRecords([
    ...finishUser(user, result),
    ...applyHighs(user, {
      kind: 'battle',
      score: Number(body.score) || 0,
      opp: Number(body.oppScore) || 0,
      format,
      oppName: String(body.oppName || 'Bracket').slice(0, 24),
      result,
    }),
  ])
  const ladder = format === 'ko8' ? [120, 500, 1200, 3200] : [120, 800, 2400]
  const coins = ladder[reached] || ladder[0]
  const gems = champion ? (format === 'ko8' ? 18 : 10) : 0
  user.coins += coins
  user.gems += gems
  const id = randomId()
  insertBattle({
    id,
    user_id: user.id,
    status: 'done',
    result,
    your_score: Number(body.score) || 0,
    opp_score: Number(body.oppScore) || 0,
    created_at: new Date().toISOString(),
    payload: { format, oppName: String(body.oppName || 'Bracket').slice(0, 24), persona: 'tournament', phase: 'done', result, roundReached: reached },
  })
  saveUser(user)
  return { result, payout: { coins, gems }, records, roundReached: reached, user: publicUser(user) }
}

function sum(cards) {
  return (cards || []).reduce((total, card) => total + (card.score?.total || 0), 0)
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

function roomCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) code += alphabet[Math.floor(Math.random() * alphabet.length)]
  return code
}

export function freshOpening(user, format, opts = {}) {
  if (!COSTS[format] || format === 'ko4' || format === 'ko8') fail('Unknown pack')
  const modifiers = normalizeModifiers(opts)
  const persona = opts.persona && PERSONAS[opts.persona] ? opts.persona : 'gallery'
  const picked = cleanClub(opts.club)
  const openingOpts = opts.neutral
    ? { weights: weights(), modifiers, clubs: modifiers.clubs, persona, club: picked }
    : pullOpts(user, { modifiers, clubs: modifiers.clubs, persona, club: picked })
  return openOpening(format, openingOpts)
}

export function enterDuel(user, format, opts = {}) {
  if (!COSTS[format]) fail('That battle format is not on the floor')
  const modifiers = normalizeModifiers(opts)
  charge(user, format, { double: Boolean(modifiers.double || opts.double) })
  saveUser(user)
  return { user: publicUser(user) }
}

export function bankOpening(user, cards, format) {
  if (!Array.isArray(cards) || !cards.length) fail('That pack is empty')
  const previousPack = user.best_pack || 0
  const previousCard = user.best_card || 0
  const absorbed = absorb(user, cards, 'challenge', packCounts(format))
  const score = sum(cards)
  const records = rememberOpening(user, format, cards, score, previousPack, previousCard)
  saveUser(user)
  return { score, records, ...absorbed, user: publicUser(user) }
}

export function awardDuel(user, { cards, result, format, modifier, score, oppScore = 0, oppName = 'Rival', persona = 'challenge' }) {
  if (!['win', 'loss', 'draw'].includes(result)) fail('Unknown result')
  if (!Array.isArray(cards) || !cards.length) fail('That pack is empty')
  const previousPack = user.best_pack || 0
  const previousCard = user.best_card || 0
  const mainScore = sum(cards.filter((card) => !card.sudden))
  const records = labelRecords([
    ...rememberOpening(user, format, cards, mainScore, previousPack, previousCard),
    ...finishUser(user, result),
    ...applyHighs(user, { kind: 'battle', score: Number(score) || 0, opp: Number(oppScore) || 0, format, oppName, result }),
  ])
  const absorbed = absorb(user, cards, 'duel', packCounts(format))
  const payout = battlePayout(user, result, { format, modifier: modifier || {} }, score)
  user.coins += payout.coins
  user.gems += payout.gems
  const id = randomId()
  insertBattle({
    id, user_id: user.id, status: 'done', result,
    your_score: Number(score) || 0, opp_score: Number(oppScore) || 0,
    created_at: new Date().toISOString(),
    payload: { format, oppName: String(oppName || 'Rival').slice(0, 18), persona, phase: 'done', result },
  })
  saveUser(user)
  return { result, payout, records, battle: { id, result }, ...absorbed, user: publicUser(user) }
}

export function stockFusion(user) {
  const table = weights()
  const first = makeCard('base', RAW_BASE, Math.random, {})
  first.score = scoreCard(first, table, {})
  const cards = [first]
  for (let i = 0; i < 5; i += 1) {
    const extra = makeCard('base', RAW_BASE, Math.random, { code: first.code })
    extra.score = scoreCard(extra, table, {})
    cards.push(extra)
  }
  const absorbed = absorb(user, cards, 'lab', { packs: 0, hobby: 0 })
  saveUser(user)
  return { stocked: cards.length, code: first.code, ...absorbed, user: publicUser(user) }
}

export function suddenPull(user, input = {}) {
  void user
  const opts = typeof input === 'boolean' ? { surge: input } : (input || {})
  return suddenCard(Math.random, 'gallery', weights(), normalizeModifiers(opts))
}

function packCounts(format) {
  const cost = COSTS[format]
  const packs = format === 'hattrick-box' || format === 'showdown' || format === 'bo3' ? (format === 'bo3' ? 3 : 3)
    : format === 'mini' || format === 'mini-case' || format === 'mini-war' || format === 'pyt' ? 4
      : format === 'full' || format === 'case' ? 8
        : 1
  return { packs, hobby: cost?.hobbyPacks || 0 }
}

export function requireLab(user) {
  if (user.role !== 'owner' && user.role !== 'dev') fail('The lab is for the owner and developers', 403)
}
