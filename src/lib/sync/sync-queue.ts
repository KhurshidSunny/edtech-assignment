import * as Y from "yjs";

import { getClientId } from "@/lib/sync/client-id";
import { HYDRATE_ORIGIN, REMOTE_ORIGIN, RESTORE_ORIGIN } from "@/lib/sync/constants";
import { syncDb } from "@/lib/sync/db";
import { arrayBufferToBase64, toArrayBuffer } from "@/lib/sync/encoding";

const MAX_ATTEMPTS = 8;
const BASE_RETRY_MS = 1000;
const FLUSH_INTERVAL_MS = 5000;
const RATE_LIMIT_BACKOFF_MS = 5000;
const LOCAL_EDIT_FLUSH_MS = 800;

const processingDocuments = new Set<string>();
const clockCounters = new Map<string, bigint>();
const activityListeners = new Set<(documentId: string) => void>();

type SendSyncResult =
  | { ok: true }
  | { ok: false; status: number; retryAfterMs?: number };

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

export async function pruneAcknowledgedSyncQueue(documentId: string): Promise<void> {
  await syncDb.syncQueue.where("[documentId+status]").equals([documentId, "acked"]).delete();
}

export async function discardFailedSyncQueue(documentId: string): Promise<void> {
  await syncDb.syncQueue.where("[documentId+status]").equals([documentId, "failed"]).delete();
  notifySyncActivity(documentId);
}

export async function retryFailedSyncQueue(documentId: string): Promise<void> {
  const failed = await syncDb.syncQueue
    .where("[documentId+status]")
    .equals([documentId, "failed"])
    .toArray();

  if (failed.length === 0) {
    return;
  }

  await Promise.all(
    failed.map((item) => {
      if (item.id === undefined) {
        return Promise.resolve();
      }

      return syncDb.syncQueue.update(item.id, {
        status: "pending",
        attempts: 0,
        lastAttemptAt: undefined,
      });
    }),
  );

  notifySyncActivity(documentId);
}

export async function initializeSyncQueue(documentId: string): Promise<void> {
  await pruneAcknowledgedSyncQueue(documentId);
  await discardFailedSyncQueue(documentId);
}

async function sendSyncOperation(
  documentId: string,
  clientId: string,
  clock: string,
  update: ArrayBuffer,
): Promise<SendSyncResult> {
  try {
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

    if (response.ok) {
      return { ok: true };
    }

    if (response.status === 429) {
      const retryAfterHeader = response.headers.get("Retry-After");
      const retryAfterSeconds = retryAfterHeader ? Number(retryAfterHeader) : NaN;

      return {
        ok: false,
        status: 429,
        retryAfterMs: Number.isFinite(retryAfterSeconds)
          ? retryAfterSeconds * 1000
          : RATE_LIMIT_BACKOFF_MS,
      };
    }

    return { ok: false, status: response.status };
  } catch {
    return { ok: false, status: 0 };
  }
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

      if (item.lastAttemptAt && now < item.lastAttemptAt) {
        continue;
      }

      if (item.lastAttemptAt && now - item.lastAttemptAt < backoffMs) {
        continue;
      }

      const result = await sendSyncOperation(
        documentId,
        item.clientId,
        item.clock,
        item.update,
      );

      if (result.ok) {
        await syncDb.syncQueue.delete(item.id);
        onPushSuccess?.();
        continue;
      }

      if (result.status === 429) {
        await syncDb.syncQueue.update(item.id, {
          lastAttemptAt: now + (result.retryAfterMs ?? RATE_LIMIT_BACKOFF_MS),
        });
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
    }

    await pruneAcknowledgedSyncQueue(documentId);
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
  let flushTimeoutId: ReturnType<typeof setTimeout> | undefined;

  const scheduleQueueFlush = () => {
    if (flushTimeoutId) {
      clearTimeout(flushTimeoutId);
    }

    flushTimeoutId = setTimeout(() => {
      flushTimeoutId = undefined;
      void processSyncQueue(documentId, onPushSuccess);
    }, LOCAL_EDIT_FLUSH_MS);
  };

  const onUpdate = (update: Uint8Array, origin: unknown) => {
    if (origin === HYDRATE_ORIGIN || origin === REMOTE_ORIGIN || origin === RESTORE_ORIGIN) {
      return;
    }

    void enqueueSyncUpdate(documentId, update).then(() => {
      scheduleQueueFlush();
    });
  };

  const onOnline = () => {
    void initializeSyncQueue(documentId).then(() => {
      void processSyncQueue(documentId, onPushSuccess);
    });
  };

  const intervalId = setInterval(() => {
    void getPendingSyncCount(documentId).then((pendingCount) => {
      if (pendingCount > 0) {
        void processSyncQueue(documentId, onPushSuccess);
      }
    });
  }, FLUSH_INTERVAL_MS);

  ydoc.on("update", onUpdate);
  window.addEventListener("online", onOnline);

  void initializeSyncQueue(documentId).then(() => {
    void processSyncQueue(documentId, onPushSuccess);
  });

  return () => {
    if (flushTimeoutId) {
      clearTimeout(flushTimeoutId);
      void processSyncQueue(documentId, onPushSuccess);
    }

    ydoc.off("update", onUpdate);
    window.removeEventListener("online", onOnline);
    clearInterval(intervalId);
  };
}
