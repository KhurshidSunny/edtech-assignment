"use client";

import type * as Y from "yjs";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Collaboration from "@tiptap/extension-collaboration";

import { EditorToolbar } from "@/components/editor/editor-toolbar";
import { SaveVersionDialog } from "@/components/editor/save-version-dialog";
import { SyncStatusBadge } from "@/components/editor/sync-status-badge";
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
    [ydoc, canEdit],
  );

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
        <SyncStatusBadge documentId={documentId} canEdit={canEdit} />
        {canEdit ? <SaveVersionDialog documentId={documentId} ydoc={ydoc} /> : null}
      </div>
      {canEdit ? <EditorToolbar editor={editor} /> : null}
      <CardContent className="p-0">
        <EditorContent editor={editor} />
      </CardContent>
    </Card>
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

  return <DocumentEditorInner documentId={documentId} ydoc={ydoc} canEdit={canEdit} />;
}
