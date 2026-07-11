"use client";

import { useMemo } from "react";
import * as Y from "yjs";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Collaboration from "@tiptap/extension-collaboration";

import { PREVIEW_ORIGIN } from "@/lib/sync/constants";
import { base64ToUint8Array } from "@/lib/sync/encoding";

type VersionPreviewProps = {
  snapshot: string | null;
  isLoading: boolean;
};

function VersionPreviewEditor({ snapshot }: { snapshot: string }) {
  const ydoc = useMemo(() => {
    const doc = new Y.Doc();
    Y.applyUpdate(doc, base64ToUint8Array(snapshot), PREVIEW_ORIGIN);
    return doc;
  }, [snapshot]);

  const editor = useEditor(
    {
      immediatelyRender: false,
      editable: false,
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
          class: "tiptap min-h-[180px] px-3 py-3 text-sm leading-6 focus:outline-none",
        },
      },
    },
    [ydoc],
  );

  return <EditorContent editor={editor} />;
}

export function VersionPreview({ snapshot, isLoading }: VersionPreviewProps) {
  if (isLoading) {
    return (
      <div className="rounded-lg border bg-muted/20 px-3 py-8 text-center text-sm text-muted-foreground">
        Loading preview...
      </div>
    );
  }

  if (!snapshot) {
    return (
      <div className="rounded-lg border bg-muted/20 px-3 py-8 text-center text-sm text-muted-foreground">
        Select a version to preview it here.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border bg-background">
      <VersionPreviewEditor snapshot={snapshot} />
    </div>
  );
}
