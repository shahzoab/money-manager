# Money Manager PWA

A full-featured personal finance web app with cloud sync, inspired by the [Money manager & expenses](https://play.google.com/store/apps/details?id=ru.innim.my_finance) Android app — with a distinct bold dark dashboard UI.

## Features

- **Auth:** Email/password + Google OAuth (Better Auth)
- **Accounts:** Multiple wallets/cards with colors, hidden accounts, starting balance, notes
- **Transactions:** Expense, income, transfer — quick-add, search, sort, duplicate, calculator
- **Categories:** Built-in templates + custom, monthly budget limits
- **Dashboard:** KPI cards, cash-flow chart, category bars, account & period filters
- **Charts & reports:** Spending analytics, budget progress
- **Multi-currency:** Per-account currency, exchange rate caching (Frankfurter API)
- **Recurring payments:** Auto-create, upcoming view, search, Web Push reminders
- **PWA:** Installable, service worker, offline cache (IndexedDB)
- **Security:** Optional PIN app lock
- **Export:** Excel, PDF, JSON backup/restore
- **Tags, settings, i18n scaffold**

## Tech Stack

Next.js 16 · PostgreSQL · Prisma 7 · Better Auth · Tailwind · Recharts · Serwist PWA

## Setup (no Docker)

### 1. Install dependencies

```bash
npm install
```

### 2. Start a local PostgreSQL database

**Option A — Prisma Dev (recommended, no Docker):**

```bash
npm run db:dev
```

Copy the `DATABASE_URL` printed in the terminal into your `.env` file.

**Option B — Existing PostgreSQL:**

Point `DATABASE_URL` in `.env` at any PostgreSQL instance (local install, Neon, Supabase, etc.).

### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env` and set at minimum:

- `DATABASE_URL`
- `BETTER_AUTH_SECRET` (32+ random characters)
- `BETTER_AUTH_URL` / `NEXT_PUBLIC_APP_URL` (e.g. `http://localhost:3000`)
- `REGISTRATION_ENABLED` (`true` by default; set to `false` to stop new accounts)

Optional: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `UPLOADTHING_TOKEN`, VAPID keys for push, and `CRON_SECRET` for automatic recurring processing.

#### Enable Google sign-up and sign-in

1. In [Google Auth Platform](https://console.cloud.google.com/auth/clients), create an OAuth client with application type **Web application** and configure its consent screen. If the app is in Testing, add the Google accounts you will use as test users.
2. Add these **Authorized redirect URIs** to that client (replace the production domain with your own):
   - `http://localhost:3000/api/auth/callback/google`
   - `https://YOUR_VERCEL_DOMAIN/api/auth/callback/google`
3. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in your local `.env` and Vercel environment settings. Both are required; the Google button is disabled when either is missing. Keep the secret server-side.
4. Set `BETTER_AUTH_URL` to the exact app origin in each environment: `http://localhost:3000` locally and your HTTPS domain in production. If using another local port, update both this URL and the registered redirect URI to match.
5. Restart the local server and redeploy Vercel after changing environment variables. Browser auth requests use the current site's origin.

Google handles registration and sign-in through the same **Continue with Google** button. `REGISTRATION_ENABLED=false` blocks creation of new users, including Google users, while existing users can still sign in.

To generate VAPID keys for Web Push:

```bash
npm run vapid:generate
```

Copy the generated public key into both `VAPID_PUBLIC_KEY` and `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, and copy the private key into `VAPID_PRIVATE_KEY`.

### 4. Apply schema

```bash
npm run db:migrate
```

### 5. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), register, and start tracking.

## Scripts

| Command                  | Description                              |
| ------------------------ | ---------------------------------------- |
| `npm run dev`            | Start dev server (webpack)               |
| `npm run build`          | Apply migrations + production build      |
| `npm run db:dev`         | Start local Postgres via Prisma Dev      |
| `npm run db:push`        | Push schema to database (prototyping)    |
| `npm run db:migrate`     | Create/run migrations (local dev)        |
| `npm run db:deploy`      | Apply pending migrations (production/CI) |
| `npm run db:studio`      | Open Prisma Studio                       |
| `npm run db:backfill-transactions` | One-time currency backfill    |
| `npm run vapid:generate` | Generate Web Push VAPID keys             |

## Automatic recurring processing

Recurring payments process through a protected route:

Use [cron-job.org](https://cron-job.org/) as the free external scheduler:

- URL: `https://YOUR_VERCEL_DOMAIN/api/recurring/process-due`
- Method: `GET`
- Schedule: every 1 hour
- Header name: `Authorization`
- Header value: `Bearer YOUR_CRON_SECRET`
- Expected response: `{"processed": number}`

The hourly cadence uses at most 744 empty database checks in a 31-day month,
compared with 44,640 checks for a minutely schedule. Use the in-app
**Process due now** action when an immediate run is needed.

Set the same `CRON_SECRET` in your Vercel project environment and in cron-job.org's request header. External schedulers cannot call `localhost`; for local development, run the curl command above with `NEXT_PUBLIC_APP_URL=http://localhost:3001` or call the local URL directly:

```bash
curl "http://localhost:3001/api/recurring/process-due" \
  -H "Authorization: Bearer $CRON_SECRET"
```

## Offline use

Open the production build over HTTPS or localhost and sign in while online.
Wait for the dashboard to load and the service worker to activate. The development
server disables the worker. Each browser or installed app needs its own first visit.

To check offline support, disconnect and reload `/dashboard`. Check the last
synced balances, then open `/transactions/new?type=income`, save a transaction,
and reload. The transaction should remain under **Pending Offline Sync**.
Reconnect with the list open and verify that it appears once in Transactions.
Balances reflect the last online sync until pending transactions upload.

Signing out or letting the session expire hides the offline snapshot. Sign in
again with the same account to sync pending entries. Clearing site data removes
any unsynced entries.

## Deploy

Deploy to Vercel with a hosted PostgreSQL (Neon, Supabase, Prisma Postgres). Set all env vars from `.env.example`.

For pooled providers, set both `DATABASE_URL` (pooled, app runtime) and `DIRECT_URL` (direct, migrations). Vercel runs `prisma migrate deploy` automatically during `npm run build`.

Before deploying this operation-optimized release, run the idempotent
transaction backfill once against production:

```bash
npm run db:backfill-transactions
```

See [`DATABASE_OPERATIONS.md`](./DATABASE_OPERATIONS.md) for the operation
budget, monitoring thresholds, and emergency registration control.

When deploying the baseline `0_init` migration to an existing production database, mark it as applied **before** the deploy that includes the migration file (do not re-run CREATE TABLE SQL on prod):

```bash
DIRECT_URL="your-prod-direct-url" npx prisma migrate resolve --applied 0_init
```
