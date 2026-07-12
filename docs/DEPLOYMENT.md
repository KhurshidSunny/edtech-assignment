# DocSync — Deployment (Vercel + Neon)

## Prerequisites

- GitHub repo pushed
- [Neon](https://neon.tech) PostgreSQL database
- [Vercel](https://vercel.com) account linked to GitHub

## Step 1 — Neon database

1. Create a project in Neon.
2. Copy the **pooled** connection string (for the app runtime).
3. Copy the **direct** connection string (for migrations only, if pooled migrate fails).

Use `sslmode=require` in the URL.

## Step 2 — Apply schema to Neon (one time)

From your machine, with Neon URL in the environment:

```bash
# PowerShell
$env:DATABASE_URL="YOUR_NEON_CONNECTION_STRING"
npx prisma migrate deploy
npm run db:seed
```

This creates tables and demo users (`owner@demo.com` / `demo123`, etc.).

## Step 3 — Import project in Vercel

1. Go to [vercel.com/new](https://vercel.com/new) → Import your GitHub repo.
2. Framework preset: **Next.js** (auto-detected).
3. Root directory: `.` (default).

`vercel.json` sets:

- `installCommand`: `npm ci`
- `buildCommand`: `npm run vercel-build` (generate client → migrate → build)

## Step 4 — Environment variables in Vercel

Project → **Settings** → **Environment Variables**. Add for **Production** (and Preview if needed):

| Name | Value |
| ---- | ----- |
| `DATABASE_URL` | Neon **pooled** connection string |
| `AUTH_SECRET` | Random secret (`openssl rand -base64 32`) |
| `AUTH_URL` | `https://YOUR-PROJECT.vercel.app` (no trailing slash) |
| `GROQ_API_KEY` | Optional — Groq key for AI summarize |

Redeploy after adding variables.

## Step 5 — Deploy

Push to `main` or click **Deploy** in Vercel. First deploy runs migrations via `vercel-build`.

## Step 6 — Verify production

1. Open your Vercel URL.
2. Register or sign in with `owner@demo.com` / `demo123` (after seed).
3. Open **Welcome to DocSync**, edit text, refresh — content persists.
4. DevTools → Network → **Offline**, edit, go online — sync badge recovers.

## Troubleshooting

| Issue | Fix |
| ----- | --- |
| `@prisma/client did not initialize` | Build must run `prisma generate`; use `postinstall` / `vercel-build` scripts |
| Login fails | Check `AUTH_SECRET` and `AUTH_URL` match production URL |
| DB connection errors | Use Neon **pooler** URL in Vercel; check `sslmode=require` |
| Migrate fails on build | Run `prisma migrate deploy` locally with Neon direct URL first |

## Local dev after Neon setup

Keep local PostgreSQL in `.env` for development, or point `.env` at Neon. Never commit `.env`.
