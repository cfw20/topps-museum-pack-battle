import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const sourcePath = process.argv[2] || '/agent/uploads/topps-museum-research_434d.md'

const CLUBS = [
  'Bayer 04 Leverkusen',
  'FC Internazionale Milano',
  'Borussia Dortmund',
  'Paris Saint-Germain',
  'RC Strasbourg Alsace',
  'Real Betis Balompié',
  'Atlético de Madrid',
  'Olympique de Marseille',
  'Manchester United',
  'Manchester City',
  'Tottenham Hotspur',
  'Real Madrid C.F.',
  'Newcastle United',
  'Crystal Palace',
  'Athletic Club',
  'FC Bayern München',
  'Aston Villa',
  'FC Barcelona',
  'Liverpool FC',
  'Arsenal FC',
  'Chelsea FC',
  'SSC Napoli',
  'FC Porto',
  'AS Monaco',
  'AFC Ajax',
  'AS Roma',
  'Juventus',
  'Celtic FC',
  'FC Salzburg',
  'AC Milan',
  'Rangers F.C.',
  'KRC Genk',
].sort((a, b) => b.length - a.length)

const SECTIONS = [
  ['base', '### Base Checklist', 'numbered'],
  ['archival', '### Archival Autographs Checklist', 'coded'],
  ['dual-auto', '### Archival Dual Autographs Checklist', 'coded'],
  ['triple-auto', '### Hat Trick Triple Autographs Checklist', 'coded'],
  ['legendary-ink', '### Legendary Ink Framed Autographs Checklist', 'coded'],
  ['marks', '### Marks of Excellence Checklist', 'coded'],
  ['framed-auto', '### Museum Framed Autographs Checklist', 'coded'],
  ['marbleized', '### Museum Marbleized Autographs Checklist', 'coded'],
  ['rookie-auto', '### Museum Rookie Autographs Checklist', 'coded'],
  ['showpiece', '### Showpiece Signatures Checklist', 'coded'],
  ['supreme-script', '### Supreme Script Legendary Autographed Book Card Checklist', 'coded'],
  ['collar-auto', '### Curated Collars Autograph Relics Checklist', 'coded'],
  ['hattrick-relic', '### Hat Trick Autograph Relics Checklist', 'coded'],
  ['home-away-auto', '### Home/Away Dual Relic Autographs Checklist', 'coded'],
  ['kit-book', '### Kit Construction Triple Relic Autograph Book Checklist', 'coded'],
  ['legacy-laces', '### Legacy Laces Autograph Relics Checklist', 'coded'],
  ['jumbo-auto', '### Momentous Material Jumbo Relic Autographs Checklist', 'coded'],
  ['museum-auto-relic', '### Museum Autograph Relics Checklist', 'coded'],
  ['framed-patch', '### Museum Framed Autograph Patch Checklist', 'coded'],
  ['rookie-auto-relic', '### Museum Rookie Autograph Relics Checklist', 'coded'],
  ['swatch-dual-auto', '### Single Player Signature Swatches Dual Relic Autographs Checklist', 'coded'],
  ['supreme-script-relic', '### Supreme Script Legendary Autographed Relic Book Checklist', 'coded'],
  ['curated-collar', '### Curated Collars Relics Checklist', 'coded'],
  ['home-away-relic', '### Home/Away Dual Relics Checklist', 'coded'],
  ['legacy-boot', '### Legacy Boot Relics Checklist', 'coded'],
  ['meaningful', '### Meaningful Material Single Relics Checklist', 'coded'],
  ['jumbo-relic', '### Momentous Material Jumbo Relics Checklist', 'coded'],
  ['nameplate', '### Museum Nameplate Relics Checklist', 'coded'],
  ['rookie-relic', '### Museum Rookie Relics Checklist', 'coded'],
  ['dual-relic', '### Single Player Swatches Dual Relics Checklist', 'coded'],
  ['triple-relic', '### Single Player Triple Relics Checklist', 'coded'],
  ['supreme-materials', '### Supreme Materials Relic Book Checklist', 'coded'],
  ['foundation', '### UEFA Foundation Patch Checklist', 'coded'],
  ['roll', '### Roll of Honor Checklist', 'coded'],
]

function sectionBody(md, heading) {
  const start = md.indexOf(heading)
  if (start < 0) throw new Error(`Missing heading ${heading}`)
  const next = md.indexOf('\n### ', start + heading.length)
  return md.slice(start, next < 0 ? md.length : next).replace(/\u00a0/g, ' ')
}

function cardLine(body, kind) {
  const lines = body.split('\n').map((l) => l.trim()).filter(Boolean)
  if (kind === 'numbered') {
    const line = lines.find((l) => /^1\s+\p{L}/u.test(l) && l.length > 200)
    if (!line) throw new Error('Base card line not found')
    return line
  }
  const line = lines.find((l) => /^[A-Z]{2,5}-[A-Z0-9]{1,4}\s+\p{L}/u.test(l))
  if (!line) throw new Error(`Coded card line not found in:\n${lines.slice(0, 8).join('\n')}`)
  return line
}

function parseSubjects(text, label) {
  const subjects = []
  let rest = text.trim()
  while (rest.length) {
    const dash = rest.indexOf(' - ')
    if (dash < 0) {
      if (rest.trim()) throw new Error(`Leftover "${rest.slice(0, 80)}" after ${label}`)
      break
    }
    const name = rest.slice(0, dash).trim()
    let after = rest.slice(dash + 3)
    let club = null
    for (const candidate of CLUBS) {
      if (after.toLowerCase().startsWith(candidate.toLowerCase())) {
        const boundary = after[candidate.length]
        if (boundary == null || boundary === ' ') {
          club = after.slice(0, candidate.length)
          after = after.slice(candidate.length).trimStart()
          break
        }
      }
    }
    if (!club) throw new Error(`No club for "${name}" near "${after.slice(0, 70)}" (${label})`)
    let rookie = false
    if (/^RC(\s|$)/.test(after)) {
      rookie = true
      after = after.slice(2).trimStart()
    }
    subjects.push({ name, club, rookie })
    rest = after
  }
  if (!subjects.length) throw new Error(`No subjects for ${label}`)
  return subjects
}

function splitNumbered(line) {
  const marks = []
  const re = /(^|\s)(\d{1,3})\s+(?=\p{Lu})/gu
  let match
  while ((match = re.exec(line))) {
    marks.push({
      num: Number(match[2]),
      contentStart: match.index + match[0].length,
    })
  }
  const accepted = []
  let expect = 1
  for (let i = 0; i < marks.length && expect <= 100; i++) {
    if (marks[i].num !== expect) continue
    const end = marks.slice(i + 1).find((m) => m.num === expect + 1)?.contentStart
    const rawEnd = end == null ? line.length : line.lastIndexOf(String(expect + 1), end)
    const body = line.slice(marks[i].contentStart, rawEnd).trim()
    accepted.push({ code: String(expect), body })
    expect++
  }
  if (expect !== 101) throw new Error(`Base parse stopped at ${expect - 1}`)
  return accepted
}

function splitCoded(line) {
  const re = /\b([A-Z]{2,5}-[A-Z0-9]{1,4})\s+/g
  const marks = []
  let match
  while ((match = re.exec(line))) {
    marks.push({ code: match[1], contentStart: match.index + match[0].length, start: match.index })
  }
  if (!marks.length) throw new Error('No codes found')
  return marks.map((mark, i) => {
    const end = i + 1 < marks.length ? marks[i + 1].start : line.length
    return { code: mark.code, body: line.slice(mark.contentStart, end).trim() }
  })
}

const md = readFileSync(sourcePath, 'utf8')
const subsets = {}

for (const [key, heading, kind] of SECTIONS) {
  const body = sectionBody(md, heading)
  const line = cardLine(body, kind)
  const pieces = kind === 'numbered' ? splitNumbered(line) : splitCoded(line)
  const cards = pieces.map((piece) => ({
    code: piece.code,
    subjects: parseSubjects(piece.body, `${key} ${piece.code}`),
  }))
  const codes = new Set()
  for (const card of cards) {
    if (codes.has(card.code)) throw new Error(`Duplicate code ${card.code} in ${key}`)
    codes.add(card.code)
  }
  subsets[key] = cards
  console.log(`${key}: ${cards.length}`)
}

subsets.grail = [
  {
    code: 'G-2',
    subjects: [{ name: 'Zlatan Ibrahimović', club: 'Juventus', rookie: false }],
  },
]
console.log('grail: 1')

// Active players whose 2025–26 club (after the January 2026 window) differs from the printed checklist.
const CLUB_2025_26 = {
  'Heung-Min Son': 'Los Angeles FC',
  'Kingsley Coman': 'Al-Nassr FC',
  'Jordan Henderson': 'Brentford FC',
  'Kyle Walker': 'Burnley FC',
  'Harry Kane': 'FC Bayern München',
  'Robert Lewandowski': 'FC Barcelona',
}
for (const cards of Object.values(subsets)) {
  for (const card of cards) {
    for (const subject of card.subjects) {
      const club = CLUB_2025_26[subject.name]
      if (club) subject.club = club
    }
  }
}

const rookies = subsets.base.filter((c) => c.subjects[0].rookie).map((c) => c.subjects[0].name)
console.log(`base rookies: ${rookies.length}`)
if (rookies.length !== 26) throw new Error(`Expected 26 base rookies, got ${rookies.length}`)

mkdirSync(resolve(root, 'data'), { recursive: true })
const out = {
  product: '2025-26 Topps Museum Collection UEFA Club Competitions',
  generatedFrom: 'uploads/topps-museum-research.md',
  subsets,
}
writeFileSync(resolve(root, 'data/checklist.json'), JSON.stringify(out))
console.log('wrote data/checklist.json')
