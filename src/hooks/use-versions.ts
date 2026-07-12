"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as Y from "yjs";

import { base64ToUint8Array, uint8ArrayToBase64 } from "@/lib/sync/encoding";
import {
  applySnapshotToDocument,
  createSyncUpdateForSnapshot,
} from "@/lib/sync/restore-document";
import { enqueueSyncUpdate, processSyncQueue } from "@/lib/sync/sync-queue";
import { persistYjsDocumentNow } from "@/lib/sync/yjs-persistence";
import type { VersionSummary } from "@/lib/services/version-service";

type UseVersionsResult = {
  versions: VersionSummary[];
  selectedVersionId: string | null;
  previewSnapshot: string | null;
  isLoading: boolean;
  isPreviewLoading: boolean;
  isRestoring: boolean;
  error: string;
  restoreNotice: string;
  selectVersion: (versionId: string) => Promise<void>;
  refresh: () => Promise<void>;
  restoreVersion: (versionId: string, ydoc: Y.Doc) => Promise<boolean>;
};

async function fetchVersions(documentId: string): Promise<{
  versions: VersionSummary[];
  error: string;
}> {
  const response = await fetch(`/api/documents/${documentId}/versions`);
  const data: {
    versions?: VersionSummary[];
    error?: { message: string };
  } = await response.json();

  if (!response.ok) {
    return {
      versions: [],
      error: data.error?.message ?? "Could not load versions",
    };
  }

  return {
    versions: data.versions ?? [],
    error: "",
  };
}

export function useVersions(documentId: string, onRestored?: () => void): UseVersionsResult {
  const restoreInFlightRef = useRef(false);
  const [versions, setVersions] = useState<VersionSummary[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [previewSnapshot, setPreviewSnapshot] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [error, setError] = useState("");
  const [restoreNotice, setRestoreNotice] = useState("");

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError("");

    const result = await fetchVersions(documentId);
    setVersions(result.versions);
    setError(result.error);
    setIsLoading(false);
  }, [documentId]);

  useEffect(() => {
    let cancelled = false;

    async function loadVersions() {
      const result = await fetchVersions(documentId);

      if (cancelled) {
        return;
      }

      setVersions(result.versions);
      setError(result.error);
      setIsLoading(false);
    }

    void loadVersions();

    return () => {
      cancelled = true;
    };
  }, [documentId]);

  const selectVersion = useCallback(
    async (versionId: string) => {
      setSelectedVersionId(versionId);
      setIsPreviewLoading(true);
      setError("");

      const response = await fetch(`/api/documents/${documentId}/versions/${versionId}`);
      const data: {
        version?: { snapshot: string };
        error?: { message: string };
      } = await response.json();

      if (!response.ok) {
        setPreviewSnapshot(null);
        setError(data.error?.message ?? "Could not load version preview");
        setIsPreviewLoading(false);
        return;
      }

      setPreviewSnapshot(data.version?.snapshot ?? null);
      setIsPreviewLoading(false);
    },
    [documentId],
  );

  const restoreVersion = useCallback(
    async (versionId: string, ydoc: Y.Doc): Promise<boolean> => {
      if (restoreInFlightRef.current) {
        return false;
      }

      const selectedVersion = versions.find((version) => version.id === versionId);

      if (!selectedVersion) {
        setError("Select a version from this document before restoring.");
        return false;
      }

      restoreInFlightRef.current = true;
      setIsRestoring(true);
      setError("");
      setRestoreNotice("");

      const currentSnapshot = Y.encodeStateAsUpdate(ydoc);

      try {
        const response = await fetch(`/api/documents/${documentId}/versions/${versionId}/restore`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            currentSnapshot: uint8ArrayToBase64(currentSnapshot),
          }),
        });

        const data: {
          snapshot?: string;
          skippedBackup?: boolean;
          restoredVersion?: { label: string | null };
          error?: { message: string };
        } = await response.json();

        if (!response.ok || !data.snapshot) {
          setError(data.error?.message ?? "Could not restore version");
          return false;
        }

        const snapshotBytes = base64ToUint8Array(data.snapshot);
        const syncUpdate = createSyncUpdateForSnapshot(ydoc, snapshotBytes);

        applySnapshotToDocument(ydoc, snapshotBytes);
        await persistYjsDocumentNow(ydoc, documentId);

        if (syncUpdate.length > 0) {
          await enqueueSyncUpdate(documentId, syncUpdate);
          await processSyncQueue(documentId);
        }

        onRestored?.();
        await refresh();
        await selectVersion(versionId);

        const restoredLabel = data.restoredVersion?.label?.trim() || "Untitled version";
        const backupMessage = data.skippedBackup
          ? "The live document already matched that version, so no backup was created."
          : "A backup of your previous content was saved as \"Before restore\".";

        setRestoreNotice(
          `Live document restored to ${restoredLabel}. ${backupMessage} You do not need to save a new version.`,
        );

        return true;
      } finally {
        restoreInFlightRef.current = false;
        setIsRestoring(false);
      }
    },
    [documentId, onRestored, refresh, selectVersion, versions],
  );

  return {
    versions,
    selectedVersionId,
    previewSnapshot,
    isLoading,
    isPreviewLoading,
    isRestoring,
    error,
    restoreNotice,
    selectVersion,
    refresh,
    restoreVersion,
  };
}
