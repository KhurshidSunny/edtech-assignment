import * as Y from "yjs";

import { HYDRATE_ORIGIN, REMOTE_ORIGIN } from "@/lib/sync/constants";
import { syncDb } from "@/lib/sync/db";
import { toArrayBuffer } from "@/lib/sync/encoding";

const PERSIST_DEBOUNCE_MS = 500;

export async function hydrateYjsDocument(ydoc: Y.Doc, documentId: string): Promise<void> {
  const record = await syncDb.documentStates.get(documentId);

  if (!record) {
    return;
  }

  Y.applyUpdate(ydoc, new Uint8Array(record.state), HYDRATE_ORIGIN);
}

export async function persistYjsDocumentNow(ydoc: Y.Doc, documentId: string): Promise<void> {
  const state = Y.encodeStateAsUpdate(ydoc);

  await syncDb.documentStates.put({
    documentId,
    state: toArrayBuffer(state),
    updatedAt: Date.now(),
  });
}

export function bindYjsPersistence(ydoc: Y.Doc, documentId: string): () => void {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const persist = () => {
    const state = Y.encodeStateAsUpdate(ydoc);

    void syncDb.documentStates.put({
      documentId,
      state: toArrayBuffer(state),
      updatedAt: Date.now(),
    });
  };

  const schedulePersist = () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    timeoutId = setTimeout(persist, PERSIST_DEBOUNCE_MS);
  };

  const onUpdate = (_update: Uint8Array, origin: unknown) => {
    if (origin === HYDRATE_ORIGIN || origin === REMOTE_ORIGIN) {
      return;
    }

    schedulePersist();
  };

  ydoc.on("update", onUpdate);

  return () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
      persist();
    }

    ydoc.off("update", onUpdate);
  };
}
