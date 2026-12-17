import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checklistPeople, slugOf } from './people.mjs'

const JERSEY = {
  'lionel messi': 10,
  'jude bellingham': 5,
  'lamine yamal': 19,
  'erling haaland': 9,
  'kylian mbappe': 9,
  ronaldo: 9,
  ronaldinho: 10,
  'zinedine zidane': 5,
  'diego maradona': 10,
  'zlatan ibrahimovic': 9,
  'david beckham': 7,
  'andres iniesta': 8,
  pedri: 8,
  'ousmane dembele': 10,
  'william saliba': 2,
  'harry kane': 9,
  'mohamed salah': 11,
  'bukayo saka': 7,
  'cole palmer': 20,
  'phil foden': 47,
  'virgil van dijk': 4,
  'kevin de bruyne': 17,
  'robert lewandowski': 9,
  'jamal musiala': 10,
  'florian wirtz': 7,
  'neymar jr': 10,
  'vini jr': 7,
  'thierry henry': 14,
  'paolo maldini': 3,
  'francesco totti': 10,
  'andrea pirlo': 21,
  'frank lampard': 8,
  'steven gerrard': 8,
  'wayne rooney': 10,
  'luis suarez': 9,
  'xavi hernandez': 6,
  'sergio aguero': 10,
  'sergio busquets': 5,
  kaka: 22,
  rodri: 16,
  gavi: 6,
  'victor osimhen': 9,
  'lautaro martinez': 10,
  'federico valverde': 8,
  rodrygo: 11,
  'martin odegaard': 8,
  'bernardo silva': 20,
  'bruno guimaraes': 39,
  'declan rice': 41,
  'trent alexander arnold': 66,
  'alessandro del piero': 10,
  'roberto baggio': 10,
  'marco van basten': 9,
  'franco baresi': 6,
  'ruud gullit': 10,
  'ryan giggs': 11,
  'paul scholes': 18,
  'roy keane': 16,
  cafu: 2,
  'luis figo': 10,
  romario: 11,
  'didier drogba': 11,
  'samuel eto o': 9,
  'karim benzema': 9,
  'eden hazard': 7,
  'gareth bale': 11,
  'toni kroos': 8,
  'luka modric': 10,
  'xabi alonso': 14,
  'fernando torres': 9,
  'raul': 7,
  deco: 20,
  'gianluigi buffon': 1,
  'iker casillas': 1,
  'manuel neuer': 1,
  savinho: 26,
  vitinha: 17,
  'joao neves': 87,
  'rafael leao': 10,
  'khvicha kvaratskhelia': 7,
  'bukayo': 7,
}

function hashString(value) {
  let hash = 2166136261
  for (const ch of String(value)) hash = Math.imul(hash ^ ch.codePointAt(0), 16777619)
  return hash >>> 0
}

function mulberry32(seed) {
  let a = seed >>> 0
  return function rand() {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function initialsOf(name) {
  return name
    .split(/\s+/)
    .map((part) => part.normalize('NFD').replace(/\p{M}/gu, ''))
    .filter((part) => /[A-Za-z]/.test(part[0] || ''))
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'M'
}

function surnameOf(name) {
  const parts = name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .split(/\s+/)
    .map((part) => part.replace(/[^A-Za-z]/g, ''))
    .filter(Boolean)
  return (parts.at(-1) || 'Museum').toLowerCase()
}

function sampleCubic(p0, p1, p2, p3, steps, widthAt) {
  const pts = []
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps
    const u = 1 - t
    const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0]
    const y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]
    const dx = 3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0])
    const dy = 3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1])
    pts.push([x, y, widthAt(dx, dy, t)])
  }
  return pts
}

function ribbon(points) {
  if (points.length < 2) return ''
  const left = []
  const right = []
  for (let i = 0; i < points.length; i += 1) {
    const [x, y, w] = points[i]
    const prev = points[Math.max(0, i - 1)]
    const next = points[Math.min(points.length - 1, i + 1)]
    let dx = next[0] - prev[0]
    let dy = next[1] - prev[1]
    const mag = Math.hypot(dx, dy) || 1
    dx /= mag
    dy /= mag
    left.push([x + -dy * w, y + dx * w])
    right.push([x - -dy * w, y - dx * w])
  }
  const cmd = [`M ${left[0][0].toFixed(1)} ${left[0][1].toFixed(1)}`]
  for (let i = 1; i < left.length; i += 1) cmd.push(`L ${left[i][0].toFixed(1)} ${left[i][1].toFixed(1)}`)
  for (let i = right.length - 1; i >= 0; i -= 1) cmd.push(`L ${right[i][0].toFixed(1)} ${right[i][1].toFixed(1)}`)
  cmd.push('Z')
  return cmd.join(' ')
}

function gesture(ch, x, y, rand) {
  const vowel = 'aeiou'.includes(ch)
  const asc = 'bdfhklt'.includes(ch)
  const desc = 'gjpqy'.includes(ch)
  const wide = 'mw'.includes(ch)
  const rise = vowel ? 34 + rand() * 18 : asc ? 46 + rand() * 16 : desc ? 18 + rand() * 8 : 16 + rand() * 12
  const drop = desc ? 28 + rand() * 14 : rand() * 6
  const adv = (wide ? 34 : 18) + (ch.charCodeAt(0) % 7) + rand() * 10
  const y2 = y - rise
  const y3 = y + (rand() * 8 - 3) + (desc ? 4 : 0)
  const c1 = [x + adv * (0.15 + rand() * 0.2), y2 - rand() * 8]
  const c2 = [x + adv * (0.55 + rand() * 0.2), y2 + rand() * 10]
  const end = [x + adv, y3]
  const strokes = []
  const widthAt = (dx, dy) => {
    const down = Math.max(0, dy)
    const speed = Math.hypot(dx, dy) || 1
    return Math.max(1.15, Math.min(6.4, 1.35 + down / (speed + 8) * 7 + (vowel ? 0.7 : 0)))
  }
  strokes.push(sampleCubic([x, y], c1, c2, end, 16, widthAt))
  if (vowel && rand() > 0.28) {
    const loopEnd = [x + adv * 0.72, y - 2]
    strokes.push(sampleCubic(end, [end[0] + 6, end[1] - rise * 0.85], [x + adv * 0.25, y + 10], loopEnd, 14, widthAt))
  }
  if (asc && rand() > 0.45) {
    strokes.push(sampleCubic([x + adv * 0.35, y - 6], [x + adv * 0.2, y - rise], [x + adv * 0.7, y - rise * 0.2], [x + adv * 0.55, y + 4], 10, () => 1.2 + rand()))
  }
  if (desc) {
    strokes.push(sampleCubic(end, [end[0] + 4, end[1] + drop], [end[0] - 8, end[1] + drop + 6], [end[0] + adv * 0.15, y + 2], 12, widthAt))
  }
  return { strokes, x: end[0] + 1.5, y: y3 }
}

export function jerseyFor(key, override) {
  const parsed = Number(override)
  if (Number.isFinite(parsed) && parsed > 0 && parsed < 100) return parsed
  if (JERSEY[key]) return JERSEY[key]
  return (hashString(key) % 98) + 1
}

export function buildSignature(name, jersey = 10) {
  const clean = String(name || 'Museum')
  const first = initialsOf(clean)
  const last = surnameOf(clean)
  const seedKey = `${first}|${last}|${jersey}`
  const rand = mulberry32(hashString(seedKey))
  const slant = -0.16 - rand() * 0.2
  let x = 24
  let y = 112
  const strokes = []
  const letters = `${first[0].toLowerCase()}${last}`.slice(0, 14)
  for (const ch of letters) {
    const step = gesture(ch, x, y, rand)
    strokes.push(...step.strokes)
    x = step.x
    y = 108 + (rand() * 10 - 5)
  }
  const hooks = 1 + (Number(jersey) % 3)
  let fx = x - 6
  let fy = y + 18
  for (let i = 0; i < hooks; i += 1) {
    const reach = 36 + rand() * 48 + (Number(jersey) % 5) * 3
    const end = [fx + reach, fy - 4 - rand() * 6]
    strokes.push(sampleCubic(
      [fx, fy],
      [fx + reach * 0.35, fy - 16 - rand() * 10],
      [fx + reach * 0.72, fy + 12],
      end,
      14,
      (dx, dy, t) => 2.4 - t * 1.3 + Math.max(0, dy) * 0.02,
    ))
    fx = end[0] * 0.92
    fy = end[1]
  }
  if ('ij'.includes(last[0]) || 'ij'.includes(first[0].toLowerCase())) {
    strokes.push(sampleCubic([40, 62], [48, 50], [58, 50], [64, 64], 8, () => 1.6))
  }
  const sheared = strokes.map((stroke) => stroke.map(([px, py, w]) => [px + (py - 110) * slant, py, Math.max(0.8, w)]))
  const d = sheared.map(ribbon).filter(Boolean).join(' ')
  const xs = []
  const ys = []
  for (const stroke of sheared) {
    for (const [px, py, w] of stroke) {
      xs.push(px - w, px + w)
      ys.push(py - w, py + w)
    }
  }
  const minX = Math.min(...xs) - 8
  const minY = Math.min(...ys) - 8
  const maxX = Math.max(...xs) + 8
  const maxY = Math.max(...ys) + 8
  const viewBox = `${minX.toFixed(1)} ${minY.toFixed(1)} ${(maxX - minX).toFixed(1)} ${(maxY - minY).toFixed(1)}`
  return { d, viewBox, seedKey }
}

export function signatureSvg({ d, viewBox }) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" fill="#000"><path d="${d}"/></svg>\n`
}

function readJerseys(root) {
  try {
    const cache = JSON.parse(readFileSync(join(root, 'data/cache/sportsdb.json'), 'utf8'))
    const out = {}
    for (const [key, row] of Object.entries(cache)) {
      const number = Number(String(row.number || '').replace(/[^\d]/g, ''))
      if (number) out[key] = number
    }
    return out
  } catch {
    return {}
  }
}

const isMain = process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))
if (isMain) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const outDir = join(root, 'client/public/signatures')
  const manifestPath = join(root, 'client/src/data/signatures.json')
  mkdirSync(outDir, { recursive: true })
  const jerseys = readJerseys(root)
  const players = {}
  let previous = {}
  try {
    previous = JSON.parse(readFileSync(manifestPath, 'utf8')).players || {}
  } catch {
    previous = {}
  }
  for (const person of checklistPeople()) {
    const prior = previous[person.key]
    if (prior && prior.kind && prior.kind !== 'ink' && prior.file) {
      players[person.key] = prior
      continue
    }
    const jersey = jerseyFor(person.key, jerseys[person.key])
    const sig = buildSignature(person.name, jersey)
    const file = `${slugOf(person.name)}.svg`
    writeFileSync(join(outDir, file), signatureSvg(sig))
    players[person.key] = {
      file,
      kind: 'ink',
      viewBox: sig.viewBox,
      d: sig.d,
      jersey,
    }
  }
  const counts = {
    players: Object.keys(players).length,
    verifiedReal: Object.values(players).filter((row) => row.kind === 'wikidata' || row.kind === 'commons').length,
    wikidata: Object.values(players).filter((row) => row.kind === 'wikidata').length,
    commons: Object.values(players).filter((row) => row.kind === 'commons').length,
    inkFallback: Object.values(players).filter((row) => row.kind === 'ink').length,
  }
  counts.verifiedReal = counts.wikidata + counts.commons
  writeFileSync(manifestPath, `${JSON.stringify({ counts, players }, null, 2)}\n`)
  console.log(`ink signatures ${counts.inkFallback} · real ${counts.verifiedReal} · players ${counts.players}`)
}
