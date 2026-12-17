function memory() {
  const map = new Map()
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  }
}

globalThis.localStorage = memory()
globalThis.sessionStorage = memory()

const { register } = await import('node:module')
register('./alias-loader.mjs', import.meta.url)
