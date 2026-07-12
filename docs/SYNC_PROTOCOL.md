# DocSync — Sync Protocol

Local-first editing: the browser is the source of truth while offline. Changes queue in IndexedDB and sync to PostgreSQL when online.

## Flow

1. **Hydrate** — load Yjs state from IndexedDB (`indexeddb-hydrate` origin)
2. **Edit** — TipTap updates Yjs; local state debounced to IndexedDB
3. **Enqueue** — each local edit appends to `syncQueue` with `clientId` + `clock`
4. **Push** — queue flushes to `POST /api/documents/:id/sync`
5. **Pull** — client requests missing updates via `GET /api/documents/:id/sync`
6. **Merge** — Yjs CRDT applies remote updates (`remote` origin)

Restore and version preview use separate origins (`restore`, `preview`) and are **not** enqueued for sync.

## Client identity

Each browser stores a stable `clientId` in `localStorage`. Every local edit gets a monotonically increasing `clock` per document.

## Push

```
POST /api/documents/:id/sync
Content-Type: application/json

{
  "clientId": "uuid",
  "clock": "12",
  "update": "<base64 Yjs update>"
}
```

Response:

```json
{
  "acked": true,
  "clock": "12",
  "duplicate": false
}
```

Duplicate `(documentId, clientId, clock)` pairs are treated as successful ACKs (idempotent retry).

## Pull

```
GET /api/documents/:id/sync?stateVector=<base64>
```

Response:

```json
{
  "updates": ["<base64 diff update>"]
}
```

The server merges stored `SyncOperation` rows into a Yjs document and returns only the diff missing from the client state vector.

## Offline behavior

- Edits continue in the editor; queue items stay `pending` while offline
- On reconnect, the sync engine retries pending items with exponential backoff
- Failed items after max retries show **Sync error** in the UI

## Conflict resolution

Yjs CRDT merge is deterministic: same updates converge to the same document state regardless of order.
