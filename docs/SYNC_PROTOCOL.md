# DocSync — Sync Protocol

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

Duplicate `(documentId, clientId, clock)` pairs are treated as successful ACKs.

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

The server merges stored operations into a Yjs document and returns only the diff missing from the client state vector.

## Origins

Local IndexedDB hydration uses origin `indexeddb-hydrate`. Remote server updates use origin `remote`. Both origins are excluded from the outbound sync queue.
