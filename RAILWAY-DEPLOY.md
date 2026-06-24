# Elevate-Ed — Railway Deployment Guide
# One command to deploy the full Next.js + SQLite app

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
WHAT THIS DEPLOYS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  Single Railway service running:
  • Next.js 14 (App Router)
  • SQLite via Prisma (persisted to Railway volume)
  • AWS SES email (your existing account)

  Pages:
  • /admin        — password-protected admin dashboard
  • /admin/login  — login page
  • /tracker      — PIN-gated mentor tracker


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 1 — CREATE RAILWAY PROJECT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  1. Go to railway.app → New project → Deploy from GitHub repo
     (or drag-and-drop this folder via the Railway CLI)
  
  Using CLI (recommended):
    npm install -g @railway/cli
    railway login
    cd elevate-ed-next
    railway init
    railway up


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 2 — ADD A PERSISTENT VOLUME (critical for SQLite)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  SQLite writes to disk. Without a volume, data resets on every deploy.

  In Railway dashboard:
  1. Open your service → Storage → Add volume
  2. Mount path: /app/data
  3. Set DATABASE_URL in env vars to: file:/app/data/elevate-ed.db


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 3 — SET ENVIRONMENT VARIABLES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  In Railway dashboard → Variables, add:

  DATABASE_URL          = file:/app/data/elevate-ed.db
  NEXTAUTH_SECRET       = (run: openssl rand -base64 32)
  NEXTAUTH_URL          = https://your-app.railway.app
  ADMIN_EMAIL           = admin@elevate-ed.net
  ADMIN_PASSWORD        = YourStrongPassword123!
  AWS_REGION            = us-east-1
  AWS_ACCESS_KEY_ID     = (from IAM user)
  AWS_SECRET_ACCESS_KEY = (from IAM user)
  FROM_EMAIL            = noreply@elevate-ed.net


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 4 — CUSTOM DOMAIN (elevate-ed.net)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  Railway dashboard → Settings → Domains → Add custom domain
  Enter: elevate-ed.net (or app.elevate-ed.net)
  
  Railway gives you a CNAME record to add at your registrar.
  SSL is automatic.

  After adding domain, update:
  NEXTAUTH_URL = https://elevate-ed.net


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STEP 5 — DEPLOY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  railway up

  Railway will:
  1. npm install
  2. prisma generate
  3. prisma migrate deploy  ← creates SQLite tables
  4. prisma db seed         ← loads default settings + sample data
  5. next build
  6. next start

  First deploy takes ~3 minutes. Subsequent deploys ~90 seconds.


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
HOW DATA FLOWS (answering your question)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ┌─────────────────────────────────────────────┐
  │           ADMIN (you)                       │
  │   /admin  →  create user + instance + PIN   │
  │            →  email sent automatically      │
  └──────────────┬──────────────────────────────┘
                 │ User receives email with PIN
                 ▼
  ┌─────────────────────────────────────────────┐
  │           MENTOR / MENTEE                   │
  │   /tracker  →  enters PIN  →  logs meetings │
  │                           →  saves reflections│
  └──────────────┬──────────────────────────────┘
                 │ All writes go to SQLite DB
                 ▼
  ┌─────────────────────────────────────────────┐
  │           ADMIN DATA VIEW                   │
  │   /admin/instances/[id]  →  all meetings    │
  │                          →  all reflections │
  │                          →  hours by goal   │
  │                          →  export CSV      │
  └─────────────────────────────────────────────┘

  YES — all tracker data automatically appears in the admin
  panel in real time. No sync needed. Same database.


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ADMIN WORKFLOW SUMMARY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  1. Go to /admin → sign in
  2. Users → "Add user" → fill name, email, role
     → system auto-creates instance + PIN
     → toggle "Send email" ON → user gets PIN by email
  3. User visits /tracker → enters PIN → starts logging
  4. You see everything in /admin/instances/[id]:
     • Overview (hours, progress ring, goal breakdown)
     • Meetings tab (every meeting logged, expandable)
     • Reflections tab (all saved reflection responses)
     • Export CSV any time
  5. Reports → full program-wide view + CSV export
  6. Settings → change app name, colors, logo, text


━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SQLITE vs POSTGRES (future scaling)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  SQLite is perfect for your scale (< 500 users, single server).
  If you ever need to scale horizontally, Railway also offers
  managed Postgres. The Prisma schema is already compatible —
  just change provider from "sqlite" to "postgresql" and
  update DATABASE_URL to a Postgres connection string.
