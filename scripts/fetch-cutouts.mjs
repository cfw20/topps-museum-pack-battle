import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checklistPeople, slugOf } from './people.mjs'
import { BORN, PLAYING_SEARCH, queriesFor } from './player-queries.mjs'
import { normName } from '../server/players.mjs'
import { TITLE, UA, licenseOk, strip, wiki } from './wiki-meta.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'client/public/players')
const cacheDir = join(root, 'data/cache')
const rawDir = join(cacheDir, 'raw')
const wikiDir = join(cacheDir, 'wiki')
const manifestPath = join(root, 'client/src/data/portraits.json')
const sportsPath = join(cacheDir, 'sportsdb.json')
const only = argValue('--only')
const force = process.argv.includes('--force')
const stars = ['Lionel Messi', 'Zinédine Zidane', 'Diego Maradona', 'Ronaldinho', 'Ronaldo', 'Zlatan Ibrahimović', 'Erling Haaland', 'Kylian Mbappé', 'Lamine Yamal', 'Jude Bellingham', 'Ousmane Dembélé', 'William Saliba', 'David Beckham', 'Andrés Iniesta', 'Pedri']

mkdirSync(outDir, { recursive: true })
mkdirSync(rawDir, { recursive: true })
mkdirSync(wikiDir, { recursive: true })

function argValue(flag) {
  const index = process.argv.indexOf(flag)
  return index >= 0 ? process.argv[index + 1] : ''
}

function readJson(path, fallback) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return fallback
  }
}

function writeJson(path, value) {
  const tmp = `${path}.tmp`
  writeFileSync(tmp, JSON.stringify(value))
  renameSync(tmp, path)
}

function tokens(name) {
  const stop = new Set(['jr', 'de', 'da', 'dos', 'das', 'van', 'von', 'del', 'della', 'di', 'la', 'le', 'el', 'st'])
  return normName(name).split(' ').filter((token) => token.length > 1 && !stop.has(token))
}

function tokenHit(queryToken, playerToken) {
  if (queryToken === playerToken) return true
  if (queryToken.length >= 5 && playerToken.startsWith(queryToken)) return true
  if (playerToken.length >= 5 && queryToken.startsWith(playerToken) && queryToken.length - playerToken.length <= 2) return true
  return false
}

function nameOverlap(playerName, query) {
  const playerTokens = tokens(playerName)
  const queryTokens = tokens(query)
  if (!playerTokens.length || !queryTokens.length) return 0
  const matched = queryTokens.filter((token) => playerTokens.some((player) => tokenHit(token, player))).length
  if (queryTokens.length === 1) return matched === 1 ? 1 : 0
  if (matched >= Math.min(2, queryTokens.length) && matched >= queryTokens.length - 1) return matched
  // A legal-name query can belong to a player listed under a short public name ("Gavira" -> Gavi).
  if (playerTokens.length === 1 && playerTokens[0].length >= 4 && queryTokens.some((token) => tokenHit(token, playerTokens[0]) || tokenHit(playerTokens[0], token))) return 1
  return 0
}

function nonPlaying(player) {
  return /manager|coach|owner|staff|president|director|assistant/i.test(player?.strPosition || '')
}

function scorePlayer(player, query, key) {
  if ((player?.strSport || '') !== 'Soccer') return -1
  const born = BORN[key]
  if (born && player.dateBorn && !String(player.dateBorn).startsWith(born)) return -1
  if (key === 'ronaldo' && /cristiano/.test(normName(player.strPlayer || ''))) return -1
  const overlap = nameOverlap(player.strPlayer || '', query)
  if (!overlap) return -1
  let score = overlap * 20
  if (normName(player.strPlayer || '') === normName(query)) score += 40
  if (player.strCutout) score += 30
  else if (player.strRender) score += 16
  else if (player.strThumb) score += 4
  if (nonPlaying(player)) score -= 12
  return score
}

let nextApi = 0
async function sportsdb(url) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const wait = Math.max(0, nextApi - Date.now())
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait))
    nextApi = Date.now() + 2100
    const response = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(25000) })
    if (response.status === 429) {
      nextApi = Date.now() + 12000 * (attempt + 1)
      continue
    }
    if (!response.ok) throw new Error(`sportsdb ${response.status}`)
    return response.json()
  }
  throw new Error('sportsdb 429')
}

async function searchSports(person) {
  let best = null
  let bestScore = 0
  let answered = false
  for (const query of queriesFor(person.key, person.name)) {
    const url = `https://www.thesportsdb.com/api/v1/json/123/searchplayers.php?p=${encodeURIComponent(query)}`
    let data
    try {
      data = await sportsdb(url)
      answered = true
    } catch (error) {
      console.warn(`sportsdb ${person.name}: ${error.message}`)
      continue
    }
    for (const player of data.player || []) {
      const score = scorePlayer(player, query, person.key)
      if (score > bestScore) {
        bestScore = score
        best = player
      }
    }
    if (best && !nonPlaying(best) && (best.strCutout || best.strRender)) break
  }
  if (!best) return answered ? { answered: true } : null
  return {
    player: best.strPlayer || '',
    team: best.strTeam || '',
    position: best.strPosition || '',
    born: best.dateBorn || '',
    number: best.strNumber || '',
    cutout: best.strCutout || best.strRender || '',
    thumb: best.strThumb || '',
    nonPlaying: nonPlaying(best),
    id: best.idPlayer || '',
  }
}

async function download(url, dest) {
  const response = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'image/*,*/*' } })
  if (!response.ok) throw new Error(`download ${response.status}`)
  const buffer = Buffer.from(await response.arrayBuffer())
  if (buffer.length < 700 || buffer.length > 12_000_000) throw new Error(`size ${buffer.length}`)
  writeFileSync(dest, buffer)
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

function badPhotoName(fileName) {
  return /logo|flag|icon|signature|autograph|badge|crest|map|stadium|jersey only|shirt only|poster|stamp|coin|cartoon|drawing|diagram|coat of arms|coach|manager|press conference|interview|suit|tuxedo|statue|waxwork/i.test(fileName)
}

async function searchTitle(name) {
  if (TITLE[name]) return TITLE[name]
  const data = await wiki(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(`${name} footballer`)}&srlimit=1&format=json&utf8=1`)
  return data.query?.search?.[0]?.title || name
}

async function leadFile(title) {
  const data = await wiki(`https://en.wikipedia.org/w/api.php?action=query&redirects=1&titles=${encodeURIComponent(title)}&prop=pageimages&piprop=name&format=json`)
  const page = Object.values(data.query?.pages || {})[0]
  return page?.pageimage || null
}

async function commonsInfo(fileName) {
  const data = await wiki(`https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(`File:${fileName}`)}&prop=imageinfo&iiprop=extmetadata|url|mime|size&iiurlwidth=900&format=json`)
  const page = Object.values(data.query?.pages || {})[0]
  if (!page || page.missing != null || !page.imageinfo?.[0]) return null
  const info = page.imageinfo[0]
  const meta = info.extmetadata || {}
  return {
    license: strip(meta.LicenseShortName?.value || meta.UsageTerms?.value || ''),
    artist: strip(meta.Artist?.value || meta.Credit?.value || 'Wikimedia Commons'),
    thumb: info.thumburl || info.url,
    mime: info.mime || '',
    fileName,
    source: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(fileName).replace(/%20/g, '_')}`,
  }
}

function usable(info) {
  if (!info?.thumb || !licenseOk(info.license)) return false
  return /image\/(jpeg|png|webp)/.test(info.mime)
}

async function searchCommons(query, name) {
  const data = await wiki(`https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6&srlimit=8&format=json&srsearch=${encodeURIComponent(query)}`)
  const nameTokens = tokens(name).filter((token) => token.length >= 4)
  for (const hit of data.query?.search || []) {
    const fileName = hit.title.replace(/^File:/, '')
    if (/\.(svg|gif|webm|ogv|pdf)$/i.test(fileName)) continue
    if (badPhotoName(fileName)) continue
    const folded = normName(fileName)
    if (nameTokens.length && !nameTokens.every((token) => folded.includes(token.slice(0, Math.min(token.length, 6))))) continue
    const info = await commonsInfo(fileName)
    if (usable(info)) return info
  }
  return null
}

const PREFERRED_FILE = {
  'zinedine zidane': 'Zinedine zidane wcf 2006-edit.jpg',
  ronaldo: 'Ronaldo 2002 cropped.jpg',
  'david beckham': 'David Beckham.jpg',
  'andres iniesta': 'Andrés Iniesta 21dec2006.jpg',
}

async function findWikiPhoto(person, preferPlaying) {
  try {
    if (PREFERRED_FILE[person.key]) {
      const preferred = await commonsInfo(PREFERRED_FILE[person.key])
      if (usable(preferred)) return preferred
    }
    const title = await searchTitle(person.name)
    if (!preferPlaying) {
      const lead = await leadFile(title)
      if (lead && !badPhotoName(lead)) {
        const info = await commonsInfo(lead)
        if (usable(info)) return info
      }
    }
    const query = preferPlaying && PLAYING_SEARCH[person.key]
      ? PLAYING_SEARCH[person.key]
      : `"${person.name}" football`
    const found = await searchCommons(query, person.name)
    if (found) return found
    if (preferPlaying) {
      const lead = await leadFile(title)
      if (lead && !badPhotoName(lead)) {
        const info = await commonsInfo(lead)
        if (usable(info)) return info
      }
    }
    return null
  } catch (error) {
    console.warn(`wiki ${person.name}: ${error.message}`)
    return null
  }
}

function silhouette(name, club) {
  const initials = name
    .split(/\s+/)
    .map((part) => part.normalize('NFD').replace(/\p{M}/gu, ''))
    .filter((part) => /[A-Za-z]/.test(part[0] || ''))
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'M'
  let hash = 0
  for (const ch of club || 'Europe') hash = (hash * 33 + ch.charCodeAt(0)) >>> 0
  const colors = ['#7a1f32', '#123a62', '#0e4b38', '#3d2a12', '#2a2440']
  const primary = colors[hash % colors.length]
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 540">
  <ellipse cx="180" cy="150" rx="62" ry="70" fill="#1b140f"/>
  <path d="M104 214 C128 292 232 292 256 214 L292 520 H68 Z" fill="#140f0c"/>
  <path d="M116 318 h128 v150 h-128z" fill="${primary}"/>
  <text x="180" y="430" text-anchor="middle" fill="#f6f0e6" font-family="Georgia, serif" font-size="54">${initials}</text>
</svg>`
}

function runPython(jobs, reportPath) {
  writeFileSync(join(cacheDir, 'cutout-jobs.json'), JSON.stringify(jobs))
  execFileSync('python3', ['scripts/image_ops.py', 'cutout', join(cacheDir, 'cutout-jobs.json'), reportPath], {
    cwd: root,
    stdio: 'inherit',
  })
  return readJson(reportPath, {})
}

const people = checklistPeople().filter((person) => {
  if (!only) return true
  const needle = only.toLowerCase()
  return needle.split(',').some((part) => person.name.toLowerCase().includes(part.trim()) || person.key.includes(part.trim()))
})

const sports = readJson(sportsPath, {})
for (const person of people) {
  if (!force && sports[person.key]?.lookedUp) continue
  const row = await searchSports(person)
  if (!row) continue
  const { answered, ...saved } = row
  sports[person.key] = { ...saved, lookedUp: true }
  writeJson(sportsPath, sports)
  const label = saved.player
    ? `${saved.player} ${saved.nonPlaying ? 'non-playing' : saved.cutout ? 'cutout' : 'no-cutout'}`
    : 'miss'
  console.log(`lookup ${person.name} ${label}`)
}

const directJobs = []
for (const person of people) {
  const row = sports[person.key]
  if (!row?.cutout || row.nonPlaying) continue
  const src = join(rawDir, `${slugOf(person.name)}.img`)
  if (force || !existsSync(src)) {
    try {
      await download(row.cutout, src)
    } catch (error) {
      console.warn(`raw ${person.name}: ${error.message}`)
      continue
    }
  }
  directJobs.push({ id: person.key, src, dest: join(outDir, `${slugOf(person.name)}.webp`), rembg: false })
}
const directReport = directJobs.length ? runPython(directJobs, join(cacheDir, 'cutout-direct.json')) : {}
const opaqueJobs = directJobs
  .filter((job) => directReport[job.id]?.reason === 'opaque')
  .map((job) => ({ ...job, rembg: true }))
const opaqueReport = opaqueJobs.length ? runPython(opaqueJobs, join(cacheDir, 'cutout-opaque.json')) : {}

const entries = {}
const needWiki = []
for (const person of people) {
  const report = directReport[person.key]?.ok ? directReport[person.key] : opaqueReport[person.key]
  const row = sports[person.key] || {}
  if (report?.ok) {
    entries[person.key] = {
      file: `${slugOf(person.name)}.webp`,
      illustrated: false,
      cutout: true,
      origin: 'thesportsdb',
      credit: 'TheSportsDB',
      license: 'TheSportsDB player cutout',
      source: row.cutout || '',
    }
    continue
  }
  needWiki.push(person)
}

const wikiJobs = []
for (const person of needWiki) {
  const row = sports[person.key] || {}
  const info = await findWikiPhoto(person, Boolean(row.nonPlaying) || Boolean(PLAYING_SEARCH[person.key]))
  if (!info) continue
  const src = join(wikiDir, `${slugOf(person.name)}.img`)
  try {
    if (force || !existsSync(src)) await download(info.thumb, src)
    wikiJobs.push({ id: person.key, src, dest: join(outDir, `${slugOf(person.name)}.webp`), rembg: true, info })
  } catch (error) {
    console.warn(`wiki download ${person.name}: ${error.message}`)
  }
}
const wikiReport = wikiJobs.length ? runPython(wikiJobs, join(cacheDir, 'cutout-wiki.json')) : {}
for (const job of wikiJobs) {
  if (!wikiReport[job.id]?.ok) continue
  const person = people.find((item) => item.key === job.id)
  entries[person.key] = {
    file: `${slugOf(person.name)}.webp`,
    illustrated: false,
    cutout: true,
    origin: 'wikimedia',
    credit: job.info.artist || 'Wikimedia Commons',
    license: job.info.license,
    source: job.info.source,
  }
}

const thumbJobs = []
for (const person of people) {
  if (entries[person.key]) continue
  const row = sports[person.key]
  if (!row?.thumb || row.nonPlaying) continue
  const src = join(rawDir, `${slugOf(person.name)}-thumb.img`)
  try {
    if (force || !existsSync(src)) await download(row.thumb, src)
    thumbJobs.push({ id: person.key, src, dest: join(outDir, `${slugOf(person.name)}.webp`), rembg: true, source: row.thumb })
  } catch (error) {
    console.warn(`thumb ${person.name}: ${error.message}`)
  }
}
const thumbReport = thumbJobs.length ? runPython(thumbJobs, join(cacheDir, 'cutout-thumb.json')) : {}
for (const job of thumbJobs) {
  if (!thumbReport[job.id]?.ok) continue
  entries[job.id] = {
    file: `${slugOf(people.find((person) => person.key === job.id).name)}.webp`,
    illustrated: false,
    cutout: true,
    origin: 'thesportsdb-rembg',
    credit: 'TheSportsDB',
    license: 'TheSportsDB player photo, background removed',
    source: job.source,
  }
}

for (const person of people) {
  if (entries[person.key]) continue
  const file = `${slugOf(person.name)}.svg`
  writeFileSync(join(outDir, file), silhouette(person.name, person.club))
  entries[person.key] = {
    file,
    illustrated: true,
    cutout: false,
    origin: 'silhouette',
    credit: 'Illustrated museum portrait',
    license: 'Original illustration',
    source: '',
  }
}

if (!only) {
  const keep = new Set(Object.values(entries).map((entry) => entry.file))
  for (const file of readdirSync(outDir)) {
    if (!keep.has(file)) rmSync(join(outDir, file), { force: true })
  }
}

const counts = {
  players: Object.keys(entries).length,
  thesportsdb: Object.values(entries).filter((entry) => entry.origin === 'thesportsdb').length,
  wikimedia: Object.values(entries).filter((entry) => entry.origin === 'wikimedia').length,
  thesportsdbRembg: Object.values(entries).filter((entry) => entry.origin === 'thesportsdb-rembg').length,
  illustrated: Object.values(entries).filter((entry) => entry.origin === 'silhouette').length,
}
const prior = readJson(manifestPath, { players: {} })
const players = only ? { ...prior.players, ...entries } : entries
const fullCounts = {
  players: Object.keys(players).length,
  thesportsdb: Object.values(players).filter((entry) => entry.origin === 'thesportsdb').length,
  wikimedia: Object.values(players).filter((entry) => entry.origin === 'wikimedia').length,
  thesportsdbRembg: Object.values(players).filter((entry) => entry.origin === 'thesportsdb-rembg').length,
  illustrated: Object.values(players).filter((entry) => entry.origin === 'silhouette').length,
}
writeFileSync(manifestPath, `${JSON.stringify({ counts: fullCounts, players }, null, 2)}\n`)
console.log(`cutouts ${JSON.stringify(fullCounts)}`)
const missedStars = stars.filter((name) => {
  const row = players[normName(name)]
  return !row || row.illustrated || !row.cutout
})
if (missedStars.length && !only) {
  console.error(`star cutouts missing: ${missedStars.join(', ')}`)
  process.exit(1)
}
