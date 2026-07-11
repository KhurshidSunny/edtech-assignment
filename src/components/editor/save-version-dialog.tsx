"use client";

import { useState } from "react";
import * as Y from "yjs";
import { BookmarkPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { uint8ArrayToBase64 } from "@/lib/sync/encoding";

type SaveVersionDialogProps = {
  documentId: string;
  ydoc: Y.Doc;
  onSaved?: () => void;
};

export function SaveVersionDialog({ documentId, ydoc, onSaved }: SaveVersionDialogProps) {
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsLoading(true);

    const snapshot = Y.encodeStateAsUpdate(ydoc);

    const response = await fetch(`/api/documents/${documentId}/versions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        label: label.trim() || undefined,
        snapshot: uint8ArrayToBase64(snapshot),
      }),
    });

    const data: { error?: { message: string } } = await response.json();

    if (!response.ok) {
      setIsLoading(false);
      setError(data.error?.message ?? "Could not save version");
      return;
    }

    setLabel("");
    setOpen(false);
    setIsLoading(false);
    onSaved?.();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        <BookmarkPlus aria-hidden />
        Save version
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Save version</DialogTitle>
          <DialogDescription>
            Store a named snapshot of the current document state in PostgreSQL.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="version-label" className="text-sm font-medium">
              Label (optional)
            </label>
            <Input
              id="version-label"
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder="Before client review"
              maxLength={120}
            />
          </div>

          {error ? <p className="text-sm text-destructive">{error}</p> : null}

          <DialogFooter>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Saving..." : "Save version"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
