"use client";

import { useCallback, useState } from "react";
import type * as Y from "yjs";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Collaboration from "@tiptap/extension-collaboration";

import { EditorToolbar } from "@/components/editor/editor-toolbar";
import { SaveVersionDialog } from "@/components/editor/save-version-dialog";
import { SyncStatusBadge } from "@/components/editor/sync-status-badge";
import { VersionTimeline } from "@/components/editor/version-timeline";
import { Card, CardContent } from "@/components/ui/card";
import { useYjsDocument } from "@/hooks/use-yjs-document";

type DocumentEditorProps = {
  documentId: string;
  canEdit: boolean;
};

type DocumentEditorInnerProps = {
  documentId: string;
  ydoc: Y.Doc;
  canEdit: boolean;
};

function DocumentEditorInner({ documentId, ydoc, canEdit }: DocumentEditorInnerProps) {
  const [versionRefreshKey, setVersionRefreshKey] = useState(0);
  const [editorGeneration, setEditorGeneration] = useState(0);

  const handleVersionRestored = useCallback(() => {
    setEditorGeneration((current) => current + 1);
    setVersionRefreshKey((current) => current + 1);
  }, []);

  const editor = useEditor(
    {
      immediatelyRender: false,
      editable: canEdit,
      extensions: [
        StarterKit.configure({
          undoRedo: false,
        }),
        Collaboration.configure({
          document: ydoc,
        }),
      ],
      editorProps: {
        attributes: {
          class:
            "tiptap min-h-[360px] w-full px-4 py-4 text-base leading-7 focus:outline-none sm:px-6 sm:py-5",
          ...(canEdit ? {} : { "aria-readonly": "true" }),
        },
      },
    },
    [ydoc, canEdit, editorGeneration],
  );

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
          <SyncStatusBadge documentId={documentId} canEdit={canEdit} />
          {canEdit ? (
            <SaveVersionDialog
              documentId={documentId}
              ydoc={ydoc}
              onSaved={() => {
                setVersionRefreshKey((current) => current + 1);
              }}
            />
          ) : null}
        </div>
        {canEdit ? <EditorToolbar editor={editor} /> : null}
        <CardContent className="p-0">
          <EditorContent editor={editor} />
        </CardContent>
      </Card>

      <VersionTimeline
        key={documentId}
        documentId={documentId}
        canEdit={canEdit}
        ydoc={ydoc}
        refreshKey={versionRefreshKey}
        onRestored={handleVersionRestored}
      />
    </div>
  );
}

export function DocumentEditor({ documentId, canEdit }: DocumentEditorProps) {
  const { ydoc, isReady } = useYjsDocument(documentId, canEdit);

  if (!isReady || !ydoc) {
    return (
      <Card className="overflow-hidden">
        <CardContent className="flex min-h-[360px] items-center justify-center px-6 py-12 text-sm text-muted-foreground">
          Loading document...
        </CardContent>
      </Card>
    );
  }

  return (
    <DocumentEditorInner
      key={documentId}
      documentId={documentId}
      ydoc={ydoc}
      canEdit={canEdit}
    />
  );
}
