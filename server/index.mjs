import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { addAppIdentity } from './identity.mjs'
import { mount } from './routes.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = resolve(root, 'dist')
const app = express()
app.use(express.json({ limit: '1mb' }))
addAppIdentity(app)
mount(app)

if (process.env.MUSEUM_DEV === '1') {
  const { createServer } = await import('vite')
  const vite = await createServer({
    configFile: resolve(root, 'vite.config.js'),
    server: { middlewareMode: true },
    appType: 'spa',
  })
  app.use(vite.middlewares)
} else {
  if (!existsSync(resolve(dist, 'index.html'))) {
    const built = spawnSync('npx', ['vite', 'build'], { cwd: root, stdio: 'inherit' })
    if (built.status !== 0) process.exit(built.status || 1)
  }
  const indexFile = resolve(dist, 'index.html')
  const page = () => readFileSync(indexFile, 'utf8').replace('</head>', '<script>window.__MUSEUM_SERVER__=true</script></head>')
  app.use(express.static(dist, { index: false }))
  app.use((req, res, next) => {
    if ((req.method !== 'GET' && req.method !== 'HEAD') || req.path.startsWith('/api')) return next()
    if (req.path.includes('.')) return next()
    res.type('html').send(page())
  })
}

const port = Number(process.env.PORT || 4173)
app.listen(port, '0.0.0.0', () => {
  console.log(`Topps Museum Pack Battle listening on ${port}`)
})
