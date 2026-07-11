"use client";

import { useMemo } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Collaboration from "@tiptap/extension-collaboration";
import * as Y from "yjs";

import { EditorToolbar } from "@/components/editor/editor-toolbar";
import { Card, CardContent } from "@/components/ui/card";

type DocumentEditorProps = {
  documentId: string;
  canEdit: boolean;
};

export function DocumentEditor({ documentId, canEdit }: DocumentEditorProps) {
  const ydoc = useMemo(() => new Y.Doc(), [documentId]);

  const editor = useEditor({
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
      },
    },
  });

  return (
    <Card className="overflow-hidden">
      {canEdit ? <EditorToolbar editor={editor} /> : null}
      <CardContent className="p-0">
        <EditorContent editor={editor} />
      </CardContent>
    </Card>
  );
}
