"use client";

import { useEffect, useState } from "react";
import type * as Y from "yjs";
import { History, RotateCcw } from "lucide-react";

import { RestoreVersionDialog } from "@/components/editor/restore-version-dialog";
import { VersionPreview } from "@/components/editor/version-preview";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useVersions } from "@/hooks/use-versions";
import { cn } from "@/lib/utils";

type VersionTimelineProps = {
  documentId: string;
  canEdit: boolean;
  ydoc: Y.Doc;
  refreshKey?: number;
  onRestored?: () => void;
};

function formatVersionDate(date: string | Date): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
}

export function VersionTimeline({
  documentId,
  canEdit,
  ydoc,
  refreshKey = 0,
  onRestored,
}: VersionTimelineProps) {
  const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);

  const {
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
  } = useVersions(documentId, onRestored);

  const selectedVersion = versions.find((version) => version.id === selectedVersionId);
  const selectedVersionLabel = selectedVersion?.label?.trim() || "Untitled version";

  async function handleConfirmRestore() {
    if (!selectedVersionId) {
      return;
    }

    const restored = await restoreVersion(selectedVersionId, ydoc);

    if (restored) {
      setRestoreDialogOpen(false);
    }
  }

  useEffect(() => {
    if (refreshKey > 0) {
      void refresh();
    }
  }, [refreshKey, refresh]);

  return (
    <>
      <Card className="h-fit">
        <CardHeader className="gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <History aria-hidden className="size-4" />
            Version history
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          {restoreNotice ? (
            <p className="rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-sm text-foreground">
              {restoreNotice}
            </p>
          ) : null}

          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading versions...</p>
          ) : versions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No saved versions yet.</p>
          ) : (
            <ul className="space-y-2">
              {versions.map((version) => {
                const author = version.createdBy.name ?? version.createdBy.email;
                const isSelected = selectedVersionId === version.id;

                return (
                  <li key={version.id}>
                    <button
                      type="button"
                      onClick={() => {
                        void selectVersion(version.id);
                      }}
                      className={cn(
                        "w-full rounded-lg border px-3 py-2 text-left transition-colors",
                        isSelected ? "border-primary bg-muted/40" : "hover:bg-muted/30",
                      )}
                    >
                      <p className="text-sm font-medium">
                        {version.label?.trim() || "Untitled version"}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {author} · {formatVersionDate(version.createdAt)}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <VersionPreview snapshot={previewSnapshot} isLoading={isPreviewLoading} />

          {canEdit && selectedVersionId && selectedVersion ? (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={isRestoring}
              onClick={() => {
                setRestoreDialogOpen(true);
              }}
            >
              <RotateCcw aria-hidden />
              Restore selected version
            </Button>
          ) : null}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full"
            onClick={() => {
              void refresh();
            }}
          >
            Refresh timeline
          </Button>
        </CardContent>
      </Card>

      <RestoreVersionDialog
        open={restoreDialogOpen}
        versionLabel={selectedVersionLabel}
        isRestoring={isRestoring}
        onOpenChange={setRestoreDialogOpen}
        onConfirm={() => {
          void handleConfirmRestore();
        }}
      />
    </>
  );
}
