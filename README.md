# DocSync

Local-first collaborative document editor with offline synchronization, deterministic conflict resolution, and version history.

**Technical assignment submission** for House of EdTech — Full Stack Developer role.

## Tech Stack

- **Next.js 16** (App Router)
- **React 19** + **TypeScript** (strict mode)
- **Tailwind CSS 4** + **shadcn/ui**
- **PostgreSQL** + Prisma
- **Auth.js** — authentication & role-based access
- **Yjs** + **IndexedDB** — local-first editing & offline sync

## Getting Started

```bash
npm install
npx prisma migrate dev
npx prisma generate
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

Copy `.env.example` to `.env` and set:

- `DATABASE_URL` — local PostgreSQL connection string
- `AUTH_SECRET` — random secret (`openssl rand -base64 32`)
- `AUTH_URL` — `http://localhost:3000`

### Database

```bash
npx prisma migrate dev
npx prisma generate
npm run db:seed
```

### Demo accounts

After seeding, sign in with:

| Email | Password | Role on sample document |
| ----- | -------- | ----------------------- |
| `owner@demo.com` | `demo123` | Owner |
| `editor@demo.com` | `demo123` | Editor |
| `viewer@demo.com` | `demo123` | Viewer |

Sample document: **Welcome to DocSync** (owned by `owner@demo.com`).

### Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Author

**Khurshid Khan**

- Portfolio: [khurshid-portfolio.netlify.app](https://khurshid-portfolio.netlify.app/)
- GitHub: [github.com/KhurshidSunny](https://github.com/KhurshidSunny)
- LinkedIn: [linkedin.com/in/khurshid49](https://linkedin.com/in/khurshid49)
