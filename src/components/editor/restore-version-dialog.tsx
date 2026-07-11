"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type RestoreVersionDialogProps = {
  open: boolean;
  versionLabel: string;
  isRestoring: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
};

export function RestoreVersionDialog({
  open,
  versionLabel,
  isRestoring,
  onOpenChange,
  onConfirm,
}: RestoreVersionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Restore version</DialogTitle>
          <DialogDescription>
            Restore <span className="font-medium text-foreground">{versionLabel}</span> to the live
            document? The current editor content will be saved once as{" "}
            <span className="font-medium text-foreground">Before restore</span>. Existing versions
            such as {versionLabel} stay in history — restore does not create a duplicate copy.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isRestoring}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="button" disabled={isRestoring} onClick={onConfirm}>
            {isRestoring ? "Restoring..." : "Restore version"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
