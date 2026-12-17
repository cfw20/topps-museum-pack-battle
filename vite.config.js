import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const root = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  root: 'client',
  base: './',
  plugins: [
    react(),
    {
      name: 'museum-localdb',
      enforce: 'pre',
      resolveId(source, importer) {
        if (!importer) return null
        const fromGame = source === './db.mjs' && importer.includes(`${sep}server${sep}game.mjs`)
        const direct = source.endsWith(`${sep}server${sep}db.mjs`) || source.endsWith('/server/db.mjs')
        if (fromGame || direct) return resolve(root, 'client/src/localdb.js')
        return null
      },
    },
    {
      name: 'museum-server-flag',
      transformIndexHtml(html) {
        if (process.env.MUSEUM_DEV !== '1') return html
        return html.replace('</head>', '<script>window.__MUSEUM_SERVER__=true</script></head>')
      },
    },
  ],
  server: {
    fs: { allow: [root] },
  },
  build: { outDir: '../dist', emptyOutDir: true },
})
