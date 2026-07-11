"use client";

import { useEffect, useState } from "react";
import * as Y from "yjs";

import { bindSyncEngine } from "@/lib/sync/sync-engine";
import { bindYjsPersistence, hydrateYjsDocument } from "@/lib/sync/yjs-persistence";

type UseYjsDocumentResult = {
  ydoc: Y.Doc | null;
  isReady: boolean;
};

type DocumentState = {
  documentId: string;
  ydoc: Y.Doc;
};

export function useYjsDocument(documentId: string, canEdit: boolean): UseYjsDocumentResult {
  const [documentState, setDocumentState] = useState<DocumentState | null>(null);

  useEffect(() => {
    let cancelled = false;
    const doc = new Y.Doc();
    let cleanupPersistence: (() => void) | undefined;
    let cleanupEngine: (() => void) | undefined;

    async function initialize() {
      await hydrateYjsDocument(doc, documentId);

      if (cancelled) {
        return;
      }

      cleanupPersistence = bindYjsPersistence(doc, documentId);
      cleanupEngine = bindSyncEngine(doc, documentId, canEdit);

      setDocumentState({
        documentId,
        ydoc: doc,
      });
    }

    void initialize();

    return () => {
      cancelled = true;
      cleanupPersistence?.();
      cleanupEngine?.();
      doc.destroy();
      setDocumentState((current) => (current?.documentId === documentId ? null : current));
    };
  }, [documentId, canEdit]);

  const isReady = documentState?.documentId === documentId;

  return {
    ydoc: isReady ? documentState.ydoc : null,
    isReady,
  };
}
