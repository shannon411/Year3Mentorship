// server.js — custom startup for Railway
// Runs migrations and seed before launching Next.js

const { execSync } = require('child_process')
const path = require('path')
const fs = require('fs')

const port = parseInt(process.env.PORT || '3000', 10)

// ── 1. Ensure database directory exists ──────────────────────────────────────
const dbUrl = process.env.DATABASE_URL || 'file:./data/elevate-ed.db'
const dbRelPath = dbUrl.replace('file:', '').replace(/\?.*$/, '')
const dbAbsPath = path.resolve(process.cwd(), dbRelPath)
const dbDir = path.dirname(dbAbsPath)

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true })
  console.log('[startup] Created database directory:', dbDir)
}

// ── 2. Run Prisma migrations ─────────────────────────────────────────────────
console.log('[startup] Running database migrations...')
try {
  execSync('npx prisma migrate deploy', {
    stdio: 'inherit',
    env: { ...process.env },
    cwd: process.cwd(),
  })
  console.log('[startup] Migrations complete')
} catch (e) {
  console.error('[startup] Migration error:', e.message)
  process.exit(1)
}

// ── 3. Run seed (upsert-safe, safe to re-run) ────────────────────────────────
console.log('[startup] Running seed...')
try {
  execSync('node prisma/seed.js', {
    stdio: 'inherit',
    env: { ...process.env },
    cwd: process.cwd(),
  })
  console.log('[startup] Seed complete')
} catch (e) {
  console.log('[startup] Seed note:', e.message)
}

// ── 4. Start Next.js ─────────────────────────────────────────────────────────
const { createServer } = require('http')
const { parse } = require('url')
const next = require('next')

const dev = process.env.NODE_ENV !== 'production'
const app = next({ dev, dir: __dirname })
const handle = app.getRequestHandler()

app.prepare().then(() => {
  createServer((req, res) => {
    const parsedUrl = parse(req.url, true)
    handle(req, res, parsedUrl)
  }).listen(port, '0.0.0.0', () => {
    console.log(`[startup] Elevate-Ed ready on http://0.0.0.0:${port}`)
  })
})
