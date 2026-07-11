"use client";

import { useEffect, useState } from "react";
import * as Y from "yjs";

import { bindSyncEngine } from "@/lib/sync/sync-engine";
import { bindYjsPersistence, hydrateYjsDocument } from "@/lib/sync/yjs-persistence";

type UseYjsDocumentResult = {
  ydoc: Y.Doc | null;
  isReady: boolean;
};

export function useYjsDocument(documentId: string, canEdit: boolean): UseYjsDocumentResult {
  const [ydoc, setYdoc] = useState<Y.Doc | null>(null);
  const [isReady, setIsReady] = useState(false);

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

      setYdoc(doc);
      setIsReady(true);
    }

    void initialize();

    return () => {
      cancelled = true;
      cleanupPersistence?.();
      cleanupEngine?.();
      doc.destroy();
      setYdoc(null);
      setIsReady(false);
    };
  }, [documentId, canEdit]);

  return { ydoc, isReady };
}
