"use client";

import { useCallback, useEffect, useState } from "react";

import {
  getFailedSyncCount,
  getPendingSyncCount,
  isDocumentSyncing,
  subscribeSyncActivity,
} from "@/lib/sync/sync-queue";
import type { SyncStatus } from "@/types";

export function useSyncStatus(documentId: string, canEdit: boolean): SyncStatus {
  const [isOnline, setIsOnline] = useState(() => {
    if (typeof navigator === "undefined") {
      return true;
    }

    return navigator.onLine;
  });
  const [pendingCount, setPendingCount] = useState(0);
  const [failedCount, setFailedCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);

  const refresh = useCallback(async () => {
    const [pending, failed] = await Promise.all([
      getPendingSyncCount(documentId),
      getFailedSyncCount(documentId),
    ]);

    setPendingCount(pending);
    setFailedCount(failed);
    setIsSyncing(isDocumentSyncing(documentId));
  }, [documentId]);

  useEffect(() => {
    void refresh();

    const intervalId = window.setInterval(() => {
      void refresh();
    }, 1500);

    const unsubscribe = subscribeSyncActivity((changedDocumentId) => {
      if (changedDocumentId === documentId) {
        void refresh();
      }
    });

    const handleOnline = () => {
      setIsOnline(true);
      void refresh();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.clearInterval(intervalId);
      unsubscribe();
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [documentId, refresh]);

  if (!isOnline) {
    return "offline";
  }

  if (failedCount > 0) {
    return "error";
  }

  if (canEdit && (pendingCount > 0 || isSyncing)) {
    return "syncing";
  }

  return "online";
}
