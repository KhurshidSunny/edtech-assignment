"use client";

import { useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type SummarizeSelectionDialogProps = {
  editor: Editor | null;
};

function extractSelectionText(editor: Editor, from: number, to: number): string {
  if (from === to) {
    return "";
  }

  return editor.state.doc.textBetween(from, to, "\n", " ").trim();
}

function readBrowserSelection(): string {
  if (typeof window === "undefined") {
    return "";
  }

  return window.getSelection()?.toString().trim() ?? "";
}

export function SummarizeSelectionDialog({ editor }: SummarizeSelectionDialogProps) {
  const [open, setOpen] = useState(false);
  const [summary, setSummary] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const lastSelectedText = useRef("");

  useEffect(() => {
    if (!editor) {
      lastSelectedText.current = "";
      return;
    }

    const rememberSelection = () => {
      const { from, to } = editor.state.selection;
      const selectedText = extractSelectionText(editor, from, to);

      if (selectedText) {
        lastSelectedText.current = selectedText;
      }
    };

    editor.on("selectionUpdate", rememberSelection);
    editor.on("focus", rememberSelection);

    return () => {
      editor.off("selectionUpdate", rememberSelection);
      editor.off("focus", rememberSelection);
    };
  }, [editor]);

  function getSelectedText(): string {
    if (!editor) {
      return readBrowserSelection() || lastSelectedText.current;
    }

    const { from, to } = editor.state.selection;
    const activeSelection = extractSelectionText(editor, from, to);

    if (activeSelection) {
      return activeSelection;
    }

    const browserSelection = readBrowserSelection();
    if (browserSelection) {
      return browserSelection;
    }

    return lastSelectedText.current;
  }

  async function openAndSummarize() {
    if (!editor) {
      return;
    }

    setOpen(true);
    setSummary("");
    setError("");
    setIsLoading(true);

    const selectedText = getSelectedText();

    if (!selectedText) {
      setIsLoading(false);
      setError("Select some text in the document first.");
      return;
    }

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setIsLoading(false);
      setError("Summarize requires an internet connection.");
      return;
    }

    try {
      const response = await fetch("/api/ai/summarize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: selectedText }),
      });

      const data: {
        summary?: string;
        error?: { message: string };
      } = await response.json();

      if (!response.ok) {
        setError(data.error?.message ?? "Could not summarize the selected text.");
        return;
      }

      if (!data.summary?.trim()) {
        setError("The AI returned an empty summary. Try again.");
        return;
      }

      setSummary(data.summary.trim());
    } catch {
      setError("Could not reach the summarize service. Check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);

    if (!nextOpen) {
      setSummary("");
      setError("");
      setIsLoading(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        aria-label="Summarize selection"
        disabled={!editor}
        onMouseDown={(event) => {
          event.preventDefault();
        }}
        onClick={() => {
          void openAndSummarize();
        }}
      >
        <Sparkles aria-hidden />
        Summarize
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Summary</DialogTitle>
            <DialogDescription>
              AI summary of the text you selected in the editor.
            </DialogDescription>
          </DialogHeader>

          {isLoading ? (
            <p className="text-sm text-muted-foreground">Summarizing selection...</p>
          ) : null}

          {error ? <p className="text-sm text-destructive">{error}</p> : null}

          {summary ? (
            <p className="rounded-lg border bg-muted/20 px-4 py-3 text-sm leading-6">{summary}</p>
          ) : null}

          {!isLoading && !error && !summary ? (
            <p className="text-sm text-muted-foreground">No summary available yet.</p>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
