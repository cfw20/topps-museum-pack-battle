import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import checklist from '../data/checklist.json' with { type: 'json' }
import { normName } from '../server/players.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'client/public/players')
const manifestPath = join(root, 'client/src/data/portraits.json')
const UA = 'MuseumPackBattlePortraitBot/1.0 (fan checklist; https://github.com/cfw20/topps-museum-pack-battle)'

const TITLE = {
  Ronaldo: 'Ronaldo (Brazilian footballer)',
  'Neymar Jr': 'Neymar',
  'Vini Jr.': 'Vinícius Júnior',
  'Kaká': 'Kaká',
  Deco: 'Deco (footballer)',
  'Raúl': 'Raúl (footballer)',
  Rodri: 'Rodri (footballer, born 1996)',
  Gavi: 'Gavi (footballer)',
  Pedri: 'Pedri',
  Ronaldinho: 'Ronaldinho',
  'Luis Suárez': 'Luis Suárez',
  'Luis Díaz': 'Luis Díaz',
  'Thiago Alcántara': 'Thiago Alcântara',
  'Sergio Agüero': 'Sergio Agüero',
  'Sergio Aguero': 'Sergio Agüero',
  'Andrés Iniesta': 'Andrés Iniesta',
  'Xavi Hernández': 'Xavi (footballer, born 1980)',
  'Lamine Yamal': 'Lamine Yamal',
  'Estêvão Willian': 'Estêvão Willian',
  'Désiré Doué': 'Désiré Doué',
  'Ousmane Dembélé': 'Ousmane Dembélé',
  'Kylian Mbappé': 'Kylian Mbappé',
  'Zinédine Zidane': 'Zinedine Zidane',
  'Zlatan Ibrahimović': 'Zlatan Ibrahimović',
  'Erling Haaland': 'Erling Haaland',
  'Jude Bellingham': 'Jude Bellingham',
  'William Saliba': 'William Saliba',
  'Lionel Messi': 'Lionel Messi',
  'Diego Maradona': 'Diego Maradona',
  'Paolo Maldini': 'Paolo Maldini',
  'Thierry Henry': 'Thierry Henry',
  'David Beckham': 'David Beckham',
  'Harry Kane': 'Harry Kane',
  'Mohamed Salah': 'Mohamed Salah',
  'Bukayo Saka': 'Bukayo Saka',
  'Cole Palmer': 'Cole Palmer',
  'Phil Foden': 'Phil Foden',
  'Virgil van Dijk': 'Virgil van Dijk',
  'Kevin De Bruyne': 'Kevin De Bruyne',
  'Robert Lewandowski': 'Robert Lewandowski',
  'Victor Osimhen': 'Victor Osimhen',
  'Jamal Musiala': 'Jamal Musiala',
  'Florian Wirtz': 'Florian Wirtz',
  'Pedri González': 'Pedri',
}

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
}

const retryOnly = process.argv.includes('--retry')
mkdirSync(outDir, { recursive: true })
mkdirSync(dirname(manifestPath), { recursive: true })

const people = new Map()
for (const cards of Object.values(checklist.subsets)) {
  for (const card of cards) {
    for (const subject of card.subjects) {
      if (!people.has(subject.name)) people.set(subject.name, subject.club || 'Europe')
    }
  }
}

function slug(name) {
  return normName(name).replace(/\s+/g, '-')
}

function kit(club) {
  if (KITS[club]) return KITS[club]
  let h = 0
  for (const ch of club || 'Europe') h = (h * 33 + ch.charCodeAt(0)) >>> 0
  const palette = [
    ['#7a1f32', '#e4c56a'],
    ['#123a62', '#d7e6f5'],
    ['#0e4b38', '#d8ffe8'],
    ['#3d2a12', '#f0d78a'],
    ['#2a2440', '#d2c4ff'],
  ]
  return palette[h % palette.length]
}

function svgFor(name, club) {
  const [primary, secondary] = kit(club)
  let h = 2166136261
  for (const ch of name) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0
  const lean = (h % 18) - 9
  const initials = name
    .split(/\s+/)
    .map((part) => part.normalize('NFD').replace(/\p{M}/gu, ''))
    .filter((part) => /[A-Za-z]/.test(part[0] || ''))
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'M'
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 450">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3a3128"/>
      <stop offset="0.45" stop-color="#1a1614"/>
      <stop offset="1" stop-color="#0c0b0d"/>
    </linearGradient>
    <radialGradient id="spot" cx="50%" cy="28%" r="55%">
      <stop offset="0" stop-color="${secondary}" stop-opacity="0.35"/>
      <stop offset="1" stop-color="${secondary}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="360" height="450" fill="url(#bg)"/>
  <rect width="360" height="450" fill="url(#spot)"/>
  <path d="M-10 40 C 80 90, 140 10, 220 70 S 340 20, 380 90" fill="none" stroke="#e4c56a" stroke-opacity="0.18" stroke-width="10"/>
  <path d="M-20 300 C 90 250, 180 360, 390 280" fill="none" stroke="#ffffff" stroke-opacity="0.05" stroke-width="18"/>
  <ellipse cx="${180 + lean}" cy="168" rx="54" ry="62" fill="#1b140f"/>
  <path d="M${118 + lean} 214 C ${130 + lean} 250, ${230 + lean} 250, ${242 + lean} 214 L ${268 + lean} 360 L ${92 + lean} 360 Z" fill="#140f0c"/>
  <path d="M${126 + lean} 292 h${108} v78 h-108z" fill="${primary}"/>
  <path d="M${126 + lean} 292 h${108} v10 h-108z" fill="${secondary}"/>
  <path d="M${168 + lean} 302 v68" stroke="${secondary}" stroke-width="6" opacity="0.8"/>
  <circle cx="${180 + lean}" cy="168" r="46" fill="none" stroke="#e4c56a" stroke-opacity="0.45"/>
  <text x="180" y="424" text-anchor="middle" fill="#f6f0e6" font-family="Georgia, serif" font-size="42" letter-spacing="4">${initials}</text>
</svg>`
}

function writeManifest(rows) {
  const players = {}
  for (const row of rows) {
    const prev = players[row.key]
    if (prev && !prev.illustrated && row.entry.illustrated) continue
    players[row.key] = row.entry
  }
  writeFileSync(manifestPath, `${JSON.stringify({ players }, null, 2)}\n`)
}

const rows = []
const prior = retryOnly ? JSON.parse(readFileSync(manifestPath, 'utf8')).players : null
for (const [name, club] of people) {
  const key = normName(name)
  const existing = prior?.[key]
  if (existing && !existing.illustrated) {
    rows.push({ name, club, key, entry: existing, skip: true })
    continue
  }
  const file = `${slug(name)}.svg`
  if (!retryOnly || !existing) writeFileSync(join(outDir, file), svgFor(name, club))
  rows.push({
    name,
    club,
    key,
    entry: existing || { file, illustrated: true, credit: 'Illustrated museum portrait', license: 'Original illustration', source: '' },
  })
}
if (!retryOnly) writeManifest(rows)
console.log(`${retryOnly ? 'retry' : 'illustrated'} ${rows.filter((row) => !row.skip).length}`)

function strip(value) {
  return String(value || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180)
}

function licenseOk(license) {
  const text = license.toLowerCase()
  if (/non-?commercial|\bnc\b|all rights reserved|fair use/.test(text)) return false
  return /public domain|\bcc0\b|cc[ -]?by|attribution/.test(text)
}

let queue = Promise.resolve()
let last = 0
function pace() {
  const gap = retryOnly ? 1100 : 70
  queue = queue.then(async () => {
    const wait = Math.max(0, gap - (Date.now() - last))
    if (wait) await new Promise((resolveWait) => setTimeout(resolveWait, wait))
    last = Date.now()
  })
  return queue
}

async function wiki(url) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    await pace()
    const response = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } })
    if (response.status === 429) {
      await new Promise((resolveWait) => setTimeout(resolveWait, 4000 * (attempt + 1)))
      continue
    }
    if (!response.ok) throw new Error(`${response.status}`)
    return response.json()
  }
  throw new Error('429')
}

async function searchTitle(name) {
  if (TITLE[name]) return TITLE[name]
  const url = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(`${name} footballer`)}&srlimit=1&format=json&utf8=1`
  const data = await wiki(url)
  return data.query?.search?.[0]?.title || name
}

async function leadFile(title) {
  const url = `https://en.wikipedia.org/w/api.php?action=query&redirects=1&titles=${encodeURIComponent(title)}&prop=pageimages&piprop=name&format=json`
  const data = await wiki(url)
  const page = Object.values(data.query?.pages || {})[0]
  return page?.pageimage || null
}

async function commonsInfo(fileName) {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(`File:${fileName}`)}&prop=imageinfo&iiprop=extmetadata|url|mime|size&iiurlwidth=480&format=json`
  const data = await wiki(url)
  const page = Object.values(data.query?.pages || {})[0]
  if (!page || page.missing != null || !page.imageinfo?.[0]) return null
  const info = page.imageinfo[0]
  const meta = info.extmetadata || {}
  return {
    license: strip(meta.LicenseShortName?.value || meta.UsageTerms?.value || ''),
    artist: strip(meta.Artist?.value || meta.Credit?.value || 'Wikimedia Commons'),
    thumb: info.thumburl,
    mime: info.mime || '',
    fileName,
    source: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(fileName).replace(/%20/g, '_')}`,
  }
}

function usable(info) {
  if (!info?.thumb || !licenseOk(info.license)) return false
  return /image\/(jpeg|png|webp)/.test(info.mime)
}

async function searchCommons(name) {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6&srlimit=10&format=json&srsearch=${encodeURIComponent(`"${name}"`)}`
  const data = await wiki(url)
  for (const hit of data.query?.search || []) {
    const fileName = hit.title.replace(/^File:/, '')
    if (/\.(svg|gif|webm|ogv|pdf)$/i.test(fileName)) continue
    if (/logo|flag|icon|signature|autograph|badge|crest|map|stadium|jersey|shirt|poster|stamp|coin|cartoon|drawing|diagram|coat of arms/i.test(fileName)) continue
    const folded = normName(fileName)
    const tokens = normName(name).split(' ').filter((token) => token.length >= 3)
    if (!tokens.length || !tokens.every((token) => folded.includes(token))) continue
    const words = fileName.split(/[^A-Za-z]+/).filter((word) => word.length > 2 && /^[A-Z]/.test(word))
    if (words.length > tokens.length + 1) continue
    const info = await commonsInfo(fileName)
    if (usable(info)) return info
  }
  return null
}

async function findPhoto(name) {
  try {
    const title = await searchTitle(name)
    const lead = await leadFile(title)
    if (lead) {
      const info = await commonsInfo(lead)
      if (usable(info)) return info
    }
    return await searchCommons(name)
  } catch (error) {
    console.warn(`lookup failed ${name}: ${error.message}`)
    return null
  }
}

function toWebp(buffer, dest) {
  const dir = mkdtempSync(join(tmpdir(), 'portrait-'))
  const src = join(dir, 'in.bin')
  writeFileSync(src, buffer)
  execFileSync('ffmpeg', ['-y', '-i', src, '-vf', 'scale=400:-2', '-frames:v', '1', '-c:v', 'libwebp', '-quality', '68', dest], { stdio: 'ignore' })
  rmSync(dir, { recursive: true, force: true })
}

async function download(info, dest) {
  await pace()
  const response = await fetch(info.thumb, { headers: { 'User-Agent': UA } })
  if (!response.ok) throw new Error(`thumb ${response.status}`)
  const buffer = Buffer.from(await response.arrayBuffer())
  toWebp(buffer, dest)
}

async function pool(items, limit, fn) {
  let index = 0
  async function worker() {
    while (index < items.length) {
      const current = index
      index += 1
      await fn(items[current], current)
    }
  }
  await Promise.all(Array.from({ length: limit }, worker))
}

let photos = 0
await pool(rows.filter((row) => !row.skip), retryOnly ? 1 : 4, async (row) => {
  const info = await findPhoto(row.name)
  if (!info) return
  const file = `${slug(row.name)}.webp`
  try {
    await download(info, join(outDir, file))
    const svg = join(outDir, `${slug(row.name)}.svg`)
    if (svg !== join(outDir, file)) rmSync(svg, { force: true })
    row.entry = {
      file,
      illustrated: false,
      credit: info.artist || 'Wikimedia Commons',
      license: info.license,
      source: info.source,
    }
    photos += 1
    if (photos % 15 === 0) writeManifest(rows)
    console.log(`photo ${photos} ${row.name}`)
  } catch (error) {
    console.warn(`download failed ${row.name}: ${error.message}`)
  }
})

writeManifest(rows)
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
console.log(`portraits done · photos ${photos} · illustrated ${rows.length - photos} · keys ${Object.keys(manifest.players).length}`)
