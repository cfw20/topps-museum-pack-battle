import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildSignature, jerseyFor, signatureSvg } from './ink-signature.mjs'
import { checklistPeople, slugOf } from './people.mjs'
import { normName } from '../server/players.mjs'
import { TITLE, licenseOk, strip, wiki } from './wiki-meta.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'client/public/signatures')
const cacheDir = join(root, 'data/cache')
const rawDir = join(cacheDir, 'sig-raw')
const titleCachePath = join(cacheDir, 'wiki-titles-sigs.json')
const manifestPath = join(root, 'client/src/data/signatures.json')
const sportsPath = join(cacheDir, 'sportsdb.json')
const only = argValue('--only')
const force = process.argv.includes('--force')

mkdirSync(outDir, { recursive: true })
mkdirSync(rawDir, { recursive: true })
mkdirSync(cacheDir, { recursive: true })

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

function tokens(name) {
  const stop = new Set(['jr', 'de', 'da', 'dos', 'das', 'van', 'von', 'del', 'della', 'di', 'la', 'le', 'el', 'st'])
  return normName(name).split(' ').filter((token) => token.length > 2 && !stop.has(token))
}

function looksLikeSignature(fileName) {
  return /signature|autograph|signatur|unterschrift|handschrift|\bsig\b/i.test(fileName)
    && !/signing|photograph|portrait|crowd|during|training|press|jersey|shirt|stadium|trophy|celebration|interview/i.test(fileName)
}

function tokenClose(fileToken, nameToken) {
  if (fileToken === nameToken) return true
  if (fileToken.startsWith(nameToken) && fileToken.length - nameToken.length <= 2) return true
  if (nameToken.startsWith(fileToken) && nameToken.length - fileToken.length <= 2 && fileToken.length >= 4) return true
  return false
}

function nameInFile(fileName, name) {
  const folded = normName(fileName)
  const nameTokens = tokens(name)
  if (!nameTokens.length) return false
  const surname = nameTokens.at(-1)
  if (!folded.includes(surname.slice(0, Math.min(surname.length, 6)))) return false
  const ignore = new Set(['signature', 'autograph', 'signatur', 'unterschrift', 'handschrift', 'firma', 'assinatura', 'autogramm', 'sig', 'svg', 'png', 'jpg', 'jpeg'])
  const fileTokens = folded.split(' ').filter((token) => token.length > 2 && !ignore.has(token))
  const extras = fileTokens.filter((token) => !nameTokens.some((part) => tokenClose(token, part)))
  return extras.length === 0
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
  return /image\/(jpeg|png|webp|svg)/.test(info.mime) || /\.(svg|png|jpe?g|webp)$/i.test(info.fileName)
}

async function searchTitle(name, cache) {
  if (cache[name]) return cache[name]
  if (TITLE[name]) {
    cache[name] = TITLE[name]
    return cache[name]
  }
  const data = await wiki(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(`${name} footballer`)}&srlimit=1&format=json&utf8=1`)
  cache[name] = data.query?.search?.[0]?.title || name
  return cache[name]
}

async function qidsFor(titles) {
  const map = {}
  for (let i = 0; i < titles.length; i += 40) {
    const batch = titles.slice(i, i + 40)
    const data = await wiki(`https://en.wikipedia.org/w/api.php?action=query&prop=pageprops&ppprop=wikibase_item&redirects=1&titles=${encodeURIComponent(batch.join('|'))}&format=json`)
    const redirects = new Map()
    for (const redirect of data.query?.redirects || []) redirects.set(redirect.from, redirect.to)
    const byTitle = new Map()
    for (const page of Object.values(data.query?.pages || {})) {
      if (page.title && page.pageprops?.wikibase_item) byTitle.set(page.title, page.pageprops.wikibase_item)
    }
    for (const title of batch) {
      const resolved = redirects.get(title) || title
      if (byTitle.get(resolved)) map[title] = byTitle.get(resolved)
    }
  }
  return map
}

async function p109For(qids) {
  const files = {}
  const ids = [...new Set(qids)]
  for (let i = 0; i < ids.length; i += 40) {
    const batch = ids.slice(i, i + 40)
    const data = await wiki(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${batch.join('|')}&props=claims&format=json`)
    for (const [qid, entity] of Object.entries(data.entities || {})) {
      const claim = entity?.claims?.P109?.[0]
      const file = claim?.mainsnak?.datavalue?.value
      if (typeof file === 'string' && file) files[qid] = file.replace(/^File:/, '')
    }
  }
  return files
}

async function searchCommons(name) {
  const surname = name.split(/\s+/).at(-1)
  const queries = [`file:${name} signature`, `file:${surname} signature`]
  for (const query of queries) {
    const data = await wiki(`https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6&srlimit=8&format=json&srsearch=${encodeURIComponent(query)}`, 600)
    for (const hit of data.query?.search || []) {
      const fileName = hit.title.replace(/^File:/, '')
      if (!looksLikeSignature(fileName)) continue
      if (!nameInFile(fileName, name)) continue
      const info = await commonsInfo(fileName)
      if (usable(info)) return info
    }
  }
  return null
}

async function download(url, dest) {
  const response = await fetch(url, { headers: { 'User-Agent': 'MuseumPackBattlePortraitBot/1.0 (fan checklist; https://github.com/cfw20/topps-museum-pack-battle)', Accept: 'image/*,*/*' } })
  if (!response.ok) throw new Error(`download ${response.status}`)
  const buffer = Buffer.from(await response.arrayBuffer())
  if (buffer.length < 200 || buffer.length > 8_000_000) throw new Error(`size ${buffer.length}`)
  writeFileSync(dest, buffer)
}

function runPython(jobs) {
  const jobsPath = join(cacheDir, 'sig-jobs.json')
  const reportPath = join(cacheDir, 'sig-report.json')
  writeFileSync(jobsPath, JSON.stringify(jobs))
  execFileSync('python3', ['scripts/image_ops.py', 'signature', jobsPath, reportPath], { cwd: root, stdio: 'inherit' })
  return readJson(reportPath, {})
}

const people = checklistPeople().filter((person) => {
  if (!only) return true
  const needle = only.toLowerCase()
  return needle.split(',').some((part) => person.name.toLowerCase().includes(part.trim()) || person.key.includes(part.trim()))
})

const titleCache = readJson(titleCachePath, {})
const sports = readJson(sportsPath, {})
const titles = []
for (const person of people) {
  let title = TITLE[person.name] || person.name
  try {
    title = await searchTitle(person.name, titleCache)
  } catch (error) {
    console.warn(`title ${person.name}: ${error.message}`)
  }
  titles.push(title)
  titleCache[person.name] = title
  writeFileSync(titleCachePath, JSON.stringify(titleCache))
  console.log(`title ${person.name} -> ${title}`)
}
const qidByTitle = await qidsFor([...new Set(titles)])
const fileByQid = await p109For(Object.values(qidByTitle))

const candidates = []
for (const person of people) {
  console.log(`seek ${person.name}`)
  const title = titleCache[person.name] || person.name
  const qid = qidByTitle[title]
  const wikidataFile = qid ? fileByQid[qid] : ''
  let info = null
  let kind = ''
  if (wikidataFile) {
    try {
      info = await commonsInfo(wikidataFile)
      if (usable(info)) kind = 'wikidata'
      else info = null
    } catch (error) {
      console.warn(`p109 ${person.name}: ${error.message}`)
    }
  }
  if (!info) {
    try {
      info = await searchCommons(person.name)
      if (info) kind = 'commons'
    } catch (error) {
      console.warn(`commons ${person.name}: ${error.message}`)
    }
  }
  if (!info) {
    console.log(`sig ${person.name} ink`)
    continue
  }
  console.log(`sig ${person.name} ${kind} ${info.fileName}`)
  const src = join(rawDir, `${slugOf(person.name)}.img`)
  try {
    if (force || !existsSync(src)) await download(info.thumb, src)
    candidates.push({ id: person.key, src, dest: join(outDir, `${slugOf(person.name)}.png`), info, kind, person })
  } catch (error) {
    console.warn(`sig download ${person.name}: ${error.message}`)
  }
}

const report = candidates.length ? runPython(candidates) : {}
const players = {}
for (const person of people) {
  const job = candidates.find((item) => item.id === person.key)
  const ok = job && report[person.key]?.ok
  if (ok) {
    players[person.key] = {
      file: `${slugOf(person.name)}.png`,
      kind: job.kind,
      credit: job.info.artist || 'Wikimedia Commons',
      license: job.info.license,
      source: job.info.source,
    }
    continue
  }
  const jersey = jerseyFor(person.key, sports[person.key]?.number)
  const sig = buildSignature(person.name, jersey)
  const file = `${slugOf(person.name)}.svg`
  writeFileSync(join(outDir, file), signatureSvg(sig))
  players[person.key] = { file, kind: 'ink', viewBox: sig.viewBox, d: sig.d, jersey }
}

if (!only) {
  const keep = new Set(Object.values(players).map((row) => row.file))
  for (const file of readdirSync(outDir)) {
    if (!keep.has(file)) rmSync(join(outDir, file), { force: true })
  }
} else {
  const prior = readJson(manifestPath, { players: {} })
  Object.assign(prior.players, players)
  Object.assign(players, prior.players)
}

const counts = {
  players: Object.keys(players).length,
  verifiedReal: Object.values(players).filter((row) => row.kind === 'wikidata' || row.kind === 'commons').length,
  wikidata: Object.values(players).filter((row) => row.kind === 'wikidata').length,
  commons: Object.values(players).filter((row) => row.kind === 'commons').length,
  inkFallback: Object.values(players).filter((row) => row.kind === 'ink').length,
}
writeFileSync(manifestPath, `${JSON.stringify({ counts, players }, null, 2)}\n`)
console.log(`signatures ${JSON.stringify(counts)}`)
