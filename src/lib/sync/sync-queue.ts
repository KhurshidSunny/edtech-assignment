import * as Y from "yjs";

import { getClientId } from "@/lib/sync/client-id";
import { HYDRATE_ORIGIN, REMOTE_ORIGIN } from "@/lib/sync/constants";
import { syncDb } from "@/lib/sync/db";
import { arrayBufferToBase64, toArrayBuffer } from "@/lib/sync/encoding";

const MAX_ATTEMPTS = 5;
const BASE_RETRY_MS = 1000;
const FLUSH_INTERVAL_MS = 5000;

const processingDocuments = new Set<string>();
const clockCounters = new Map<string, bigint>();
const activityListeners = new Set<(documentId: string) => void>();

function notifySyncActivity(documentId: string): void {
  for (const listener of activityListeners) {
    listener(documentId);
  }
}

export function subscribeSyncActivity(listener: (documentId: string) => void): () => void {
  activityListeners.add(listener);
  return () => {
    activityListeners.delete(listener);
  };
}

export function isDocumentSyncing(documentId: string): boolean {
  return processingDocuments.has(documentId);
}

async function getNextClock(documentId: string): Promise<bigint> {
  const cached = clockCounters.get(documentId);

  if (cached !== undefined) {
    const next = cached + BigInt(1);
    clockCounters.set(documentId, next);
    return next;
  }

  const queued = await syncDb.syncQueue.where("documentId").equals(documentId).toArray();
  let maxClock = BigInt(0);

  for (const item of queued) {
    const clock = BigInt(item.clock);

    if (clock > maxClock) {
      maxClock = clock;
    }
  }

  const next = maxClock + BigInt(1);
  clockCounters.set(documentId, next);
  return next;
}

export async function enqueueSyncUpdate(
  documentId: string,
  update: Uint8Array,
): Promise<void> {
  const clientId = getClientId();
  const clock = await getNextClock(documentId);

  await syncDb.syncQueue.add({
    documentId,
    clientId,
    clock: clock.toString(),
    update: toArrayBuffer(update),
    status: "pending",
    attempts: 0,
    createdAt: Date.now(),
  });

  notifySyncActivity(documentId);
}

export async function getPendingSyncCount(documentId: string): Promise<number> {
  return syncDb.syncQueue.where("[documentId+status]").equals([documentId, "pending"]).count();
}

export async function getFailedSyncCount(documentId: string): Promise<number> {
  return syncDb.syncQueue.where("[documentId+status]").equals([documentId, "failed"]).count();
}

async function sendSyncOperation(
  documentId: string,
  clientId: string,
  clock: string,
  update: ArrayBuffer,
): Promise<boolean> {
  const response = await fetch(`/api/documents/${documentId}/sync`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      clientId,
      clock,
      update: arrayBufferToBase64(update),
    }),
  });

  return response.ok;
}

export async function processSyncQueue(
  documentId: string,
  onPushSuccess?: () => void,
): Promise<void> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return;
  }

  if (processingDocuments.has(documentId)) {
    return;
  }

  processingDocuments.add(documentId);
  notifySyncActivity(documentId);

  try {
    const pending = await syncDb.syncQueue
      .where("[documentId+status]")
      .equals([documentId, "pending"])
      .sortBy("createdAt");

    for (const item of pending) {
      if (item.id === undefined) {
        continue;
      }

      const now = Date.now();
      const backoffMs = BASE_RETRY_MS * 2 ** item.attempts;

      if (item.lastAttemptAt && now - item.lastAttemptAt < backoffMs) {
        continue;
      }

      try {
        const success = await sendSyncOperation(
          documentId,
          item.clientId,
          item.clock,
          item.update,
        );

        if (success) {
          await syncDb.syncQueue.update(item.id, { status: "acked" });
          onPushSuccess?.();
          continue;
        }

        const attempts = item.attempts + 1;

        if (attempts >= MAX_ATTEMPTS) {
          await syncDb.syncQueue.update(item.id, {
            status: "failed",
            attempts,
            lastAttemptAt: now,
          });
          continue;
        }

        await syncDb.syncQueue.update(item.id, {
          attempts,
          lastAttemptAt: now,
        });
      } catch {
        const attempts = item.attempts + 1;

        if (attempts >= MAX_ATTEMPTS) {
          await syncDb.syncQueue.update(item.id, {
            status: "failed",
            attempts,
            lastAttemptAt: now,
          });
          continue;
        }

        await syncDb.syncQueue.update(item.id, {
          attempts,
          lastAttemptAt: now,
        });
      }
    }
  } finally {
    processingDocuments.delete(documentId);
    notifySyncActivity(documentId);
  }
}

export function bindSyncQueue(
  ydoc: Y.Doc,
  documentId: string,
  onPushSuccess?: () => void,
): () => void {
  const onUpdate = (update: Uint8Array, origin: unknown) => {
    if (origin === HYDRATE_ORIGIN || origin === REMOTE_ORIGIN) {
      return;
    }

    void enqueueSyncUpdate(documentId, update).then(() => {
      void processSyncQueue(documentId, onPushSuccess);
    });
  };

  const onOnline = () => {
    void processSyncQueue(documentId, onPushSuccess);
  };

  const intervalId = setInterval(() => {
    void processSyncQueue(documentId, onPushSuccess);
  }, FLUSH_INTERVAL_MS);

  ydoc.on("update", onUpdate);
  window.addEventListener("online", onOnline);

  void processSyncQueue(documentId, onPushSuccess);

  return () => {
    ydoc.off("update", onUpdate);
    window.removeEventListener("online", onOnline);
    clearInterval(intervalId);
  };
}
