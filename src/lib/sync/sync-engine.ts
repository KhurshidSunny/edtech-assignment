import * as Y from "yjs";

import { REMOTE_ORIGIN } from "@/lib/sync/constants";
import { base64ToUint8Array, uint8ArrayToBase64 } from "@/lib/sync/encoding";
import { processSyncQueue, bindSyncQueue } from "@/lib/sync/sync-queue";

export async function pullRemoteUpdates(ydoc: Y.Doc, documentId: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return false;
  }

  try {
    const stateVector = Y.encodeStateVector(ydoc);
    const params = new URLSearchParams({
      stateVector: uint8ArrayToBase64(stateVector),
    });

    const response = await fetch(`/api/documents/${documentId}/sync?${params.toString()}`);

    if (!response.ok) {
      return false;
    }

    const data: { updates?: string[] } = await response.json();

    for (const update of data.updates ?? []) {
      Y.applyUpdate(ydoc, base64ToUint8Array(update), REMOTE_ORIGIN);
    }

    return true;
  } catch {
    return false;
  }
}

export function bindSyncEngine(ydoc: Y.Doc, documentId: string, canEdit: boolean): () => void {
  const afterPush = () => {
    void pullRemoteUpdates(ydoc, documentId);
  };

  const runSync = () => {
    void pullRemoteUpdates(ydoc, documentId).then(() => {
      if (canEdit) {
        void processSyncQueue(documentId, afterPush);
      }
    });
  };

  const onVisibilityChange = () => {
    if (document.visibilityState === "visible") {
      runSync();
    }
  };

  const onOnline = () => {
    runSync();
  };

  runSync();

  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("online", onOnline);

  const cleanupQueue = canEdit ? bindSyncQueue(ydoc, documentId, afterPush) : undefined;

  return () => {
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.removeEventListener("online", onOnline);
    cleanupQueue?.();
  };
}
