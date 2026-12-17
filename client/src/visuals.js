import portraits from './data/portraits.json'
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
    credit: row.credit || '',
    license: row.license || '',
    source: row.source || '',
  }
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
  if (card.flags?.museumGold || card.parallelId === 'gold' || card.parallelId === 'gold7' || card.isGrail) return 'gold'
  if (card.printRun === 1 || ['diamond', 'black', 'emerald', 'silver'].includes(card.parallelId)) return 'silver'
  return 'blue'
}

export function signaturePath(name) {
  let hash = 2166136261
  const text = String(name || 'Museum')
  for (const ch of text) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619)
  const rnd = () => {
    hash = Math.imul(hash ^ 0x9e3779b9, 0x85ebca6b) >>> 0
    return (hash % 1000) / 1000
  }
  let x = 4
  let y = 18 + rnd() * 8
  let path = `M ${x.toFixed(1)} ${y.toFixed(1)}`
  const steps = 4 + Math.floor(rnd() * 3)
  for (let i = 0; i < steps; i += 1) {
    const cx = x + 8 + rnd() * 18
    const cy = 4 + rnd() * 28
    x += 16 + rnd() * 14
    y = 8 + rnd() * 24
    path += ` Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`
  }
  return path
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
