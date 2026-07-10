# DocSync — Architecture

## Overview

DocSync is a local-first collaborative document editor built with Next.js 16, TypeScript, and PostgreSQL.

## System diagram

![Architecture overview](diagrams/architecture-overview.png)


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
