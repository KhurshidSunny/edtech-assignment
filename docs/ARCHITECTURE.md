# DocSync — Architecture

## Overview

DocSync is a local-first collaborative document editor built with Next.js 16, TypeScript, and PostgreSQL.

## System diagram

![Architecture overview](diagrams/architecture-overview.png)

## Database

PostgreSQL via Prisma ORM.

| Table | Purpose |
| ----- | ------- |
| `User` | Account email, name, and password hash |
| `Document` | Document title, owner, and content version counter |
| `DocumentCollaborator` | Shared access with `OWNER`, `EDITOR`, or `VIEWER` role |
| `SyncOperation` | Yjs update log for offline sync (`documentId`, `clientId`, `clock` unique) |
| `DocumentVersion` | Named snapshot of document state for timeline and restore |
| `AuditLog` | Record of actions such as version restore or permission changes |

Relationships:
- Each document has one owner (`Document.ownerId` → `User`)
- Collaborators link a user to a document with a role
- One row per user per document (`@@unique([documentId, userId])`)
- Sync operations are append-only per client clock
- Versions store a binary snapshot and optional parent for timeline

Run migrations:

```bash
npm install
npx prisma migrate dev
npx prisma generate
npm run db:seed
```

## Demo data

| User | Email | Password |
| ---- | ----- | -------- |
| Demo Owner | `owner@demo.com` | `demo123` |
| Demo Editor | `editor@demo.com` | `demo123` |
| Demo Viewer | `viewer@demo.com` | `demo123` |

Sample document **Welcome to DocSync** is owned by the demo owner. Editor and viewer are collaborators on that document.

## Document API

| Method | Route | Access |
| ------ | ----- | ------ |
| GET | `/api/documents` | Signed-in user |
| POST | `/api/documents` | Signed-in user |
| GET | `/api/documents/[id]` | Owner, editor, or viewer |
| PATCH | `/api/documents/[id]` | Owner or editor |
| DELETE | `/api/documents/[id]` | Owner only |

## Collaborator API

| Method | Route | Access |
| ------ | ----- | ------ |
| GET | `/api/documents/[id]/collaborators` | Owner, editor, or viewer |
| POST | `/api/documents/[id]/collaborators` | Owner only |
| PATCH | `/api/documents/[id]/collaborators/[userId]` | Owner only |
| DELETE | `/api/documents/[id]/collaborators/[userId]` | Owner only |

Collaborator roles are `EDITOR` or `VIEWER`. The document owner is stored on `Document.ownerId`, not in the collaborator table.

## Share dialog

Document owners open **Share** from `/documents/[id]` to invite collaborators by email, change roles, or remove access. Editors and viewers can open the same dialog in read-only mode to see who has access.

The UI uses `ShareDocumentDialog` with the `useCollaborators` hook, which calls the collaborator API routes above.

## Dashboard

The `/dashboard` page lists documents the signed-in user owns or collaborates on. Owners and collaborators can create new documents from the dashboard dialog.

Document pages live at `/documents/[id]`. Access is checked on the server before the page renders. Users without access receive a not-found response.

## Editor

The document editor uses TipTap with a Yjs document model. Owner and editor roles can type in the editor. Viewer role opens the page in read-only mode.

## Local storage

Yjs document state is persisted in IndexedDB through Dexie. Updates are debounced and saved locally so content survives refresh and offline use.

## Sync queue

Local Yjs edits are enqueued in IndexedDB with a stable client ID and incrementing clock. Pending operations flush when the browser is online, on a five-second interval, and after reconnect.

Failed sends retry with exponential backoff before the item is marked failed.

## Sync API

| Method | Route | Access |
| ------ | ----- | ------ |
| GET | `/api/documents/[id]/sync?stateVector=<base64>` | Owner, editor, or viewer |
| POST | `/api/documents/[id]/sync` | Owner or editor |

Push requests store Yjs updates in `SyncOperation` with idempotent `(documentId, clientId, clock)` keys. Pull requests return updates missing from the client state vector.

## Background sync

The sync engine pulls remote updates on load, reconnect, and tab focus. After a successful push, the client pulls again so multiple editors converge on the same document state.

## Sync status UI

The document editor shows an online, offline, syncing, or error badge based on network state and pending IndexedDB sync queue items.

## Permissions

Viewer accounts can open documents in read-only mode. POST requests to the sync API from viewers return 403 and write a `SYNC_REJECTED` row to `AuditLog`.

## Version API

| Method | Route | Access |
| ------ | ----- | ------ |
| GET | `/api/documents/[id]/versions` | Owner, editor, or viewer |
| POST | `/api/documents/[id]/versions` | Owner or editor |

POST saves a Yjs snapshot to `DocumentVersion` with an optional label and records `VERSION_CREATED` in the audit log.

| Method | Route | Access |
| ------ | ----- | ------ |
| GET | `/api/documents/[id]/versions/[versionId]` | Owner, editor, or viewer |
| POST | `/api/documents/[id]/versions/[versionId]/restore` | Owner or editor |

The version timeline sidebar lists saved versions, shows a read-only preview, and lets owners/editors restore a snapshot. Restore creates a backup version first and writes `VERSION_RESTORED` to the audit log.

## Rate limiting

Sync GET and POST requests are rate limited per user and document. Excess requests return HTTP 429 with code `RATE_LIMITED`.

## AI summarize

| Method | Route | Access |
| ------ | ----- | ------ |
| POST | `/api/ai/summarize` | Signed-in user |

The editor toolbar can summarize selected text through Groq using the Vercel AI SDK. Set `GROQ_API_KEY` in `.env` to enable the feature.

## Testing

| Command | Purpose |
| ------- | ------- |
| `npm test` | Vitest unit tests for permissions, payload limits, and Yjs merge |
| `npm run test:e2e` | Playwright offline edit and sync recovery scenario |

Unit tests live in `tests/unit/`. E2E tests live in `tests/e2e/`. Playwright reuses a running dev server locally when `http://localhost:3000` is already available.

## CI

GitHub Actions runs on every push and pull request to `main`/`master`:

1. Install dependencies
2. Apply Prisma migrations against a PostgreSQL service container
3. Seed demo data
4. `npm run lint`
5. `npm run typecheck`
6. `npm test`
7. `npm run test:e2e` (Playwright + Chromium)
8. `npm run build`

Workflow file: `.github/workflows/ci.yml`

## Folder structure

```
src/
├── app/                 # Pages, layouts, API routes
├── components/
│   ├── ui/              # Shared UI components
│   ├── editor/          # Editor-related components
│   ├── documents/       # Document list and sharing UI
│   └── layout/          # Header, footer, shell
├── lib/
│   ├── constants/       # App constants
│   ├── db/              # Database client
│   ├── auth/            # Authentication
│   ├── sync/            # Offline sync logic
│   ├── services/        # Business logic
│   └── validators/      # Request validation
├── hooks/               # React hooks
└── types/               # Shared TypeScript types

tests/
├── unit/
├── integration/
└── e2e/

docs/
├── ARCHITECTURE.md
└── diagrams/            # Architecture diagram images
```


## Environment setup

```bash
copy .env.example .env
```

Set `DATABASE_URL`, `AUTH_SECRET`, and `AUTH_URL` in `.env`.

