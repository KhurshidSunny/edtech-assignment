# DocSync — Architecture

## Overview

DocSync is a local-first collaborative document editor: Next.js 16, TypeScript, PostgreSQL (Prisma), Auth.js, TipTap + Yjs, IndexedDB (Dexie).

**Related docs:** [Sync protocol](SYNC_PROTOCOL.md) · [Security](SECURITY.md) · [Deployment](DEPLOYMENT.md)

![Architecture overview](diagrams/architecture-overview.png)

## Core design

| Layer | Responsibility |
| ----- | -------------- |
| **Browser** | TipTap editor, Yjs CRDT, IndexedDB persistence, sync queue |
| **API** | Auth, documents, collaborators, sync push/pull, versions, AI summarize |
| **PostgreSQL** | Users, documents, sync log, version snapshots, audit log |

**Local-first:** edits work offline; sync queue pushes when online. **Merge:** Yjs CRDT (deterministic). **Versions:** named snapshots with safe restore (backup first).

## Database

| Table | Purpose |
| ----- | ------- |
| `User` | Account credentials |
| `Document` | Title, owner, content version counter |
| `DocumentCollaborator` | Shared access (`EDITOR` / `VIEWER`) |
| `SyncOperation` | Append-only Yjs update log |
| `DocumentVersion` | Named snapshots for timeline / restore |
| `AuditLog` | Restore, sharing, sync rejection events |

```bash
npm install
npx prisma migrate dev
npm run db:generate   # also runs on postinstall
npm run db:seed
```

## Demo accounts

| Email | Password | Role on sample doc |
| ----- | -------- | ------------------ |
| `owner@demo.com` | `demo123` | Owner |
| `editor@demo.com` | `demo123` | Editor |
| `viewer@demo.com` | `demo123` | Viewer |

Sample document: **Welcome to DocSync**.

## Main features

- **Dashboard** — list owned and shared documents
- **Editor** — owner/editor can type; viewer read-only
- **Share dialog** — owner invites collaborators by email
- **Sync** — offline queue, push/pull API, status badge
- **Version history** — save, preview, restore with backup
- **AI summarize** — optional Groq selection summary (`GROQ_API_KEY`)

## API summary

| Area | Routes |
| ---- | ------ |
| Auth | `/api/auth/*`, register |
| Documents | CRUD `/api/documents` |
| Collaborators | `/api/documents/[id]/collaborators` |
| Sync | GET/POST `/api/documents/[id]/sync` |
| Versions | `/api/documents/[id]/versions` + restore |
| AI | POST `/api/ai/summarize` |

Access rules and rate limits: see [SECURITY.md](SECURITY.md). Sync wire format: see [SYNC_PROTOCOL.md](SYNC_PROTOCOL.md).

## Testing & CI

```bash
npm test              # Vitest unit tests
npm run test:e2e      # Playwright offline sync
```

GitHub Actions (`.github/workflows/ci.yml`): lint → typecheck → test → e2e → build.

## Environment

Copy `.env.example` to `.env`. Required: `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`.

Production deployment: [DEPLOYMENT.md](DEPLOYMENT.md).

## Folder structure

```
src/app/           Pages and API routes
src/components/    UI, editor, documents
src/lib/           Auth, db, sync, services, validators
src/hooks/         React hooks
tests/unit/        Vitest
tests/e2e/         Playwright
docs/              Architecture, sync, security, deployment
```
