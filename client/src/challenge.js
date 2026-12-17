import { suddenCard } from '../../server/engine.mjs'
import { COSTS } from '../../server/game.mjs'

const FORMATS = new Set(Object.entries(COSTS).filter(([, cost]) => cost.battle).map(([id]) => id))

export function mulberry32(seed) {
  let a = seed >>> 0
  return function rng() {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function bytesToB64(bytes) {
  let bin = ''
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i])
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function b64ToBytes(text) {
  const pad = text.length % 4 === 0 ? '' : '='.repeat(4 - (text.length % 4))
  const bin = atob(text.replace(/-/g, '+').replace(/_/g, '/') + pad)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i)
  return bytes
}

export async function encodeChallenge(payload) {
  const json = JSON.stringify(payload)
  if (typeof CompressionStream === 'undefined') return `MB1U.${bytesToB64(new TextEncoder().encode(json))}`
  const stream = new Blob([json]).stream().pipeThrough(new CompressionStream('deflate-raw'))
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer())
  return `MB1.${bytesToB64(bytes)}`
}

export async function decodeChallenge(text) {
  const clean = String(text || '').trim().replace(/\s+/g, '')
  let json
  if (clean.startsWith('MB1U.')) json = new TextDecoder().decode(b64ToBytes(clean.slice(5)))
  else if (clean.startsWith('MB1.')) {
    const bytes = b64ToBytes(clean.slice(4))
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
    json = await new Response(stream).text()
  } else throw new Error('That challenge code is not from this gallery')
  const data = JSON.parse(json)
  if (!FORMATS.has(data.format) || !Array.isArray(data.cards) || !data.cards.length) throw new Error('That challenge code is incomplete')
  return data
}

export function seededSudden(code, round) {
  const rng = mulberry32((Number(code.seed) || 1) + round * 9973)
  return suddenCard(rng, 'gallery', code.weights, {
    surge: Boolean(code.surge),
    relicRampage: Boolean(code.relicRampage),
    lowNumber: Boolean(code.lowNumber),
    legendBoost: Boolean(code.legendBoost),
    clubs: code.clubs || [],
  })
}
