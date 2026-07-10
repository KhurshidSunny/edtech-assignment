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
```

## UI layout

- shadcn/ui components in `src/components/ui/`
- `AppShell` wraps pages with header and footer
- Footer shows author name, portfolio, GitHub, and LinkedIn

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

Set `DATABASE_URL` in `.env` to the local PostgreSQL connection string.
