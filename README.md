# CricPulse Live — Cricket Live Sports Tracker

A full-stack Cricket-only Live Sports Tracker built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **PostgreSQL**, **Prisma ORM**, and **CricketData.org (CricAPI)**.

## Features
- **Live Cricket Scores**: Auto-polling live scoreboard with runs, wickets, overs, current run rate (CRR), required run rate (RRR), target score, toss info, format (`TEST`, `ODI`, `T20`), and venue.
- **Automatic Schedule Categorization**: Automatically classifies API fixtures into `LIVE`, `UPCOMING`, `COMPLETED`, `POSTPONED`, and `CANCELLED`, and partitions Today's and Tomorrow's matches in the user's configured timezone (`Asia/Kolkata` default).
- **Full Match Scorecards**: Innings-by-innings batting tables, bowling figures, extras, and fall of wickets.
- **Tournaments & Points Tables**: IPL, ICC World Cups, Asia Cup, bilateral series, standings, wins/losses, points, and Net Run Rate (NRR).
- **Teams & Players**: Team directory with **Follow Team** persistence in PostgreSQL, plus searchable Player Directory with career batting and bowling stats.
- **Authentication & Personalisation**: Secure bcrypt password hashing, HTTP-only JWT sessions, password reset flow, personalised dashboard, favourite teams, and deduplicated game-day notifications.
- **Background Cron Sync**: Server-side `node-cron` scheduler (`src/instrumentation.ts` + `src/lib/cron.ts`) and Vercel Cron endpoint (`/api/cron/sync`).

---

## 1. Cricket Sports API Setup (CricketData.org)
1. Create an account at [https://cricketdata.org/](https://cricketdata.org/).
2. Copy your API key from the CricketData dashboard.
3. Open `.env` (copied from `.env.example`) and set:
   ```env
   CRICAPI_KEY="your-actual-cricketdata-api-key"
   CRICAPI_BASE_URL="https://api.cricapi.com/v1"
   ```
4. Never commit `.env` to GitHub. All API requests are executed strictly server-side.

---

## 2. Local Development Setup
1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Start PostgreSQL (Prisma Postgres local server or external PostgreSQL)**:
   ```bash
   npx prisma dev -n cricket-tracker -P 51214 --shadow-db-port 51215
   ```
   Copy the `DATABASE_URL` printed in your terminal into `.env`.
3. **Run Prisma migrations**:
   ```bash
   npx prisma migrate dev
   ```
4. **Start the Next.js development server**:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:3000`, register an account, and click **Sync Now** (or wait for the automatic startup cron sync).

---

## 3. GitHub Upload Instructions
```bash
git init
git add .
git commit -m "feat: complete Cricket Live Sports Tracker"
git branch -M main
git remote add origin https://github.com/<your-username>/cricket-live-tracker.git
git push -u origin main
```

---

## 4. Render Deployment Instructions (Recommended)

A `render.yaml` Blueprint is included in the root of this repository for deploying both the **Next.js Web Service** and a managed **Render PostgreSQL** database.

### Option A: Deploy via Render Blueprint (`render.yaml`)
1. Push this project to a GitHub repository (make sure `.env` is **not** committed — it is already ignored in `.gitignore`).
2. Log in to [Render](https://dashboard.render.com/), click **New + → Blueprint**, and select your GitHub repository.
3. Render will detect `render.yaml` and create:
   - `cricket-tracker-db` (PostgreSQL database)
   - `cricpulse-live` (Node.js Web Service running `npm install && npm run build` and `npm run render:start`)
4. When prompted for **`RAPIDAPI_KEY`**, paste your RapidAPI key (`cricket-live-line-advance.p.rapidapi.com`). `AUTH_SECRET`, `CRON_SECRET`, and `DATABASE_URL` are generated/wired automatically.
5. Click **Apply** and wait for the build & `prisma migrate deploy` to complete. Your app will be live at `https://cricpulse-live.onrender.com` (or your assigned `.onrender.com` URL).

### Option B: Manual Render Setup
1. Create a **PostgreSQL** instance on Render and copy its **Internal Database URL**.
2. Create a **Web Service** connected to your GitHub repo:
   - **Runtime:** Node
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm run render:start`
   - **Health Check Path:** `/api/health`
3. Add these **Environment Variables**:
   - `DATABASE_URL` — Render PostgreSQL Internal URL
   - `AUTH_SECRET` — strong 32+ char random secret
   - `CRON_SECRET` — random secret for `/api/cron/sync`
   - `CRICKET_API_PROVIDER` — `rapidapi`
   - `RAPIDAPI_KEY` — your RapidAPI key
   - `RAPIDAPI_HOST` — `cricket-live-line-advance.p.rapidapi.com`
   - `NEXT_PUBLIC_APP_TIMEZONE` — `Asia/Kolkata`
   - `NEXT_PUBLIC_LIVE_POLL_MS` — `120000`

*(Note: Render's Free Web Service spins down after 15 minutes of inactivity and wakes on the next request. Background `node-cron` runs automatically whenever the instance is awake.)*

---

## 5. Vercel Deployment Instructions
1. Provision a managed PostgreSQL database (e.g. **Neon**, **Supabase**, or **Prisma Postgres**).
2. Import your GitHub repository into [Vercel](https://vercel.com/).
3. Configure these **Environment Variables** in Vercel Project Settings:
   - `DATABASE_URL` — your production PostgreSQL connection string
   - `AUTH_SECRET` — a strong 32+ character random string
   - `CRICAPI_KEY` — your CricketData.org API key
   - `CRICAPI_BASE_URL` — `https://api.cricapi.com/v1`
   - `CRON_SECRET` — random secret used by Vercel Cron to authorize `/api/cron/sync`
   - `NEXT_PUBLIC_APP_TIMEZONE` — `Asia/Kolkata`
4. Run database migrations against production:
   ```bash
   npx prisma migrate deploy
   ```
5. Deploy! `vercel.json` automatically configures Vercel Cron jobs for `/api/cron/sync?mode=live` and `/api/cron/sync?mode=full`.
