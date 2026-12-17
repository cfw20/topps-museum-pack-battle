export const UA = 'MuseumPackBattlePortraitBot/1.0 (fan checklist; https://github.com/cfw20/topps-museum-pack-battle)'

export const TITLE = {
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
  'Sergio Agϋero': 'Sergio Agüero',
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
  'Sir David Beckham': 'David Beckham',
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
  Savinho: 'Savinho',
  Vitinha: 'Vitinha (footballer, born 2000)',
  Rodrygo: 'Rodrygo',
  'Heung-Min Son': 'Son Heung-min',
  'Kang-in Lee': 'Lee Kang-in',
  'João Pedro': 'João Pedro (footballer, born 2001)',
  'João Neves': 'João Neves',
  'Samuel Eto\'o': 'Samuel Eto\'o',
}

let queue = Promise.resolve()
let last = 0

export function pace(gap = 280) {
  queue = queue.then(async () => {
    const wait = Math.max(0, gap - (Date.now() - last))
    if (wait) await new Promise((resolve) => setTimeout(resolve, wait))
    last = Date.now()
  })
  return queue
}

export async function wiki(url, gap = 280) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    await pace(gap)
    let response
    try {
      response = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(25000) })
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 2000 * (attempt + 1)))
      continue
    }
    if (response.status === 429 || response.status === 503) {
      await new Promise((resolve) => setTimeout(resolve, 2500 * (attempt + 1)))
      continue
    }
    if (!response.ok) throw new Error(`${response.status}`)
    const data = await response.json()
    if (data?.error?.code === 'cirrussearch-too-busy-error') {
      await new Promise((resolve) => setTimeout(resolve, 1500 * (attempt + 1)))
      continue
    }
    if (data?.error) throw new Error(data.error.code || 'wiki error')
    return data
  }
  throw new Error('wiki retries exhausted')
}

export function strip(value) {
  return String(value || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 180)
}

export function licenseOk(license) {
  const text = String(license || '').toLowerCase()
  if (!text) return false
  if (/non-?commercial|\bnc\b|all rights reserved|fair use/.test(text)) return false
  return /public domain|\bcc0\b|\bpd\b|cc[ -]?by|attribution|gfdl|copyrighted free use/.test(text)
}
