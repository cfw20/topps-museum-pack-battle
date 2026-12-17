import { pathToFileURL } from 'node:url'
import { resolve as resolvePath } from 'node:path'

const localdb = pathToFileURL(resolvePath('client/src/localdb.js')).href

export async function resolve(specifier, context, next) {
  const parent = context.parentURL || ''
  const fromGame = specifier === './db.mjs' && parent.includes('/server/game.mjs')
  const direct = specifier.endsWith('/server/db.mjs')
  if (fromGame || direct) return { url: localdb, shortCircuit: true }
  return next(specifier, context)
}
