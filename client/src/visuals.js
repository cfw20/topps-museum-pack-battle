import portraits from './data/portraits.json'
import signatures from './data/signatures.json'
import { normName, shortClub } from '../../server/players.mjs'

const KITS = {
  'FC Barcelona': ['#a50044', '#004d98'],
  'Real Madrid C.F.': ['#f4f1ea', '#c6a15b'],
  'Manchester City': ['#6cabdd', '#ffffff'],
  'Manchester United': ['#da291c', '#f6e27a'],
  'Liverpool FC': ['#c8102e', '#ffffff'],
  'Arsenal FC': ['#ef0107', '#ffffff'],
  'Chelsea FC': ['#034694', '#ffffff'],
  'Paris Saint-Germain': ['#004170', '#da020e'],
  'FC Bayern München': ['#dc052d', '#ffffff'],
  Juventus: ['#111111', '#ffffff'],
  'AC Milan': ['#fb090b', '#111111'],
  'FC Internazionale Milano': ['#011e80', '#111111'],
  'Atlético de Madrid': ['#cb3524', '#ffffff'],
  'Borussia Dortmund': ['#fde100', '#111111'],
  'Tottenham Hotspur': ['#132257', '#ffffff'],
  'Newcastle United': ['#241f20', '#ffffff'],
  'SSC Napoli': ['#12a0d7', '#ffffff'],
  'AS Roma': ['#8e1f2f', '#f0c75e'],
  'AFC Ajax': ['#d2122e', '#ffffff'],
  'Celtic FC': ['#018749', '#ffffff'],
  'Bayer 04 Leverkusen': ['#e32221', '#111111'],
  'Crystal Palace': ['#1b458f', '#c4122e'],
  'Aston Villa': ['#670e36', '#95bfe5'],
  'Athletic Club': ['#ee2523', '#ffffff'],
  'Olympique de Marseille': ['#2faee0', '#ffffff'],
  'AS Monaco': ['#e30613', '#ffffff'],
  'FC Porto': ['#0033a0', '#ffffff'],
  'RC Strasbourg Alsace': ['#0072ce', '#ffffff'],
  'Real Betis Balompié': ['#00954c', '#ffffff'],
  'FC Salzburg': ['#e10600', '#ffffff'],
  'Rangers F.C.': ['#1b458f', '#ffffff'],
  'KRC Genk': ['#1b4f9c', '#ffffff'],
  'Los Angeles FC': ['#c39e6d', '#000000'],
  'Al-Nassr FC': ['#ffd200', '#0033a0'],
  'Brentford FC': ['#e30613', '#ffffff'],
  'Burnley FC': ['#6c1d45', '#99d6ea'],
}

export function kitOf(club = '') {
  if (KITS[club]) return KITS[club]
  let hash = 0
  for (const ch of club) hash = (hash * 33 + ch.charCodeAt(0)) >>> 0
  const palette = [
    ['#7a1f32', '#e4c56a'],
    ['#123a62', '#d7e6f5'],
    ['#0e4b38', '#d8ffe8'],
    ['#3d2a12', '#f0d78a'],
    ['#2a2440', '#d2c4ff'],
  ]
  return palette[hash % palette.length]
}

export function portraitFor(name) {
  const row = portraits.players?.[normName(name)]
  if (!row?.file) return null
  return {
    src: `${import.meta.env.BASE_URL}players/${row.file}`,
    illustrated: Boolean(row.illustrated),
    cutout: Boolean(row.cutout),
    origin: row.origin || (row.illustrated ? 'silhouette' : ''),
    credit: row.credit || '',
    license: row.license || '',
    source: row.source || '',
  }
}

export function signatureFor(name) {
  const row = signatures.players?.[normName(name)]
  if (!row || (row.kind !== 'wikidata' && row.kind !== 'commons') || !row.file) return { kind: 'unavailable', src: '' }
  return {
    src: `${import.meta.env.BASE_URL}signatures/${row.file}`,
    kind: row.kind,
    credit: row.credit || '',
    license: row.license || '',
    source: row.source || '',
  }
}

export function inkHex(tone) {
  if (tone === 'gold') return '#f2d48a'
  if (tone === 'silver') return '#f5f7fb'
  return '#2f6bff'
}

export function inkSheen(tone) {
  if (tone === 'gold') return ['#fffdf2', '#ffe7a8', '#f2d48a']
  if (tone === 'silver') return ['#ffffff', '#f5f7fb', '#8d97a8']
  return ['#9ec0ff', '#2f6bff', '#163a9a']
}

export function clubLine(card) {
  const clubs = []
  for (const subject of card.subjects || []) {
    const label = shortClub(subject.club)
    if (label && !clubs.includes(label)) clubs.push(label)
  }
  return clubs.join(' · ')
}

export function inkTone(card) {
  if (card.flags?.museumGold || card.flags?.framed || card.isGrail || ['gold', 'gold7', 'grail'].includes(card.parallelId)) return 'gold'
  if (card.printRun === 1 || ['diamond', 'black', 'onyx', 'emerald', 'silver'].includes(card.parallelId)) return 'silver'
  return 'blue'
}

export function oddsLine(card) {
  if (!card?.odds) return ''
  const parts = []
  if (card.odds.hobby) parts.push(`Hobby 1:${card.odds.hobby}`)
  if (card.odds.hattrick) parts.push(`Hat-Trick 1:${card.odds.hattrick}`)
  return parts.join(' · ')
}

export function initials(name = '') {
  return name
    .split(/\s+/)
    .map((part) => part.normalize('NFD').replace(/\p{M}/gu, ''))
    .filter((part) => /[A-Za-z]/.test(part[0] || ''))
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'M'
}
