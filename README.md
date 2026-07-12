# DocSync

Local-first collaborative document editor with offline synchronization, deterministic conflict resolution, and version history.

**Technical assignment submission** for House of EdTech — Full Stack Developer role.

**Live demo:** _Add your Vercel URL after deploy — e.g. `https://docsync-xxx.vercel.app`_

## Tech stack

- Next.js 16 (App Router) · React 19 · TypeScript
- PostgreSQL + Prisma · Auth.js
- TipTap + Yjs · IndexedDB (Dexie)
- Vitest · Playwright · GitHub Actions CI

## Quick start

```bash
npm install
copy .env.example .env   # set DATABASE_URL, AUTH_SECRET, AUTH_URL
npx prisma migrate dev
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Demo login

| Email | Password |
| ----- | -------- |
| `owner@demo.com` | `demo123` |
| `editor@demo.com` | `demo123` |
| `viewer@demo.com` | `demo123` |

## Documentation

| Doc | Contents |
| --- | -------- |
| [Architecture](docs/ARCHITECTURE.md) | System overview, data model, features |
| [Sync protocol](docs/SYNC_PROTOCOL.md) | Offline queue, push/pull, merge |
| [Security](docs/SECURITY.md) | Auth, roles, audit, rate limits |
| [Deployment](docs/DEPLOYMENT.md) | Vercel + Neon step-by-step |

## Scripts

| Command | Purpose |
| ------- | ------- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm test` | Unit tests |
| `npm run test:e2e` | E2E tests |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |

## Deployment

See **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** for Vercel + Neon setup, environment variables, and production verification.

## Author

**Khurshid Khan**

- Portfolio: [khurshid-portfolio.netlify.app](https://khurshid-portfolio.netlify.app/)
- GitHub: [github.com/KhurshidSunny](https://github.com/KhurshidSunny)
- LinkedIn: [linkedin.com/in/khurshid49](https://linkedin.com/in/khurshid49)
