# DocSync — Security

## Authentication

- Email/password sign-in via Auth.js credentials provider
- Passwords stored as bcrypt hashes (`SALT_ROUNDS = 12`)
- Session handled by Auth.js; `AUTH_SECRET` must be a strong random value in every environment

## Authorization

| Role | Edit document | Share / manage collaborators | Delete document |
| ---- | ------------- | ---------------------------- | --------------- |
| Owner | Yes | Yes | Yes |
| Editor | Yes | No | No |
| Viewer | Read-only | No | No |

- Document pages and API routes check access before returning data
- Viewers receive **403** on sync push; the attempt is logged as `SYNC_REJECTED` in `AuditLog`

## Data validation

- API inputs validated with Zod schemas
- Sync update payloads capped at **256 KiB**
- Version snapshots capped at **2 MiB**

## Rate limiting

- Sync **POST** (push) is rate limited per user and document (180 requests / minute)
- Excess requests return **429** with code `RATE_LIMITED`

## Audit log

Sensitive actions write to `AuditLog`:

- Version create / restore
- Collaborator add, remove, role change
- Sync rejected from viewers

## Secrets

Never commit `.env`. Production requires:

| Variable | Purpose |
| -------- | ------- |
| `DATABASE_URL` | Neon PostgreSQL connection string |
| `AUTH_SECRET` | Auth.js signing secret |
| `AUTH_URL` | Public app URL (e.g. `https://your-app.vercel.app`) |
| `GROQ_API_KEY` | Optional; AI summarize only |

## Client storage

- Document Yjs state and sync queue live in browser IndexedDB (local-first)
- Only signed-in users with document access can pull/push via the API
