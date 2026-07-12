"use client";

import { useState } from "react";
import { Share2, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useCollaborators } from "@/hooks/use-collaborators";
import { cn } from "@/lib/utils";

type ShareDocumentDialogProps = {
  documentId: string;
  canManage: boolean;
};

const roleLabels = {
  OWNER: "Owner",
  EDITOR: "Editor",
  VIEWER: "Viewer",
} as const;

const selectClassName = cn(
  "h-9 w-full rounded-lg border border-input bg-background px-3 text-sm shadow-xs outline-none",
  "focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30",
);

export function ShareDocumentDialog({ documentId, canManage }: ShareDocumentDialogProps) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"EDITOR" | "VIEWER">("EDITOR");

  const {
    owner,
    collaborators,
    isLoading,
    isSaving,
    error,
    addCollaborator,
    updateCollaboratorRole,
    removeCollaborator,
  } = useCollaborators(documentId);

  async function handleInvite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const added = await addCollaborator(email.trim(), inviteRole);

    if (added) {
      setEmail("");
      setInviteRole("EDITOR");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline" size="sm" className="w-full shrink-0 sm:w-auto">
            <Share2 aria-hidden />
            Share
          </Button>
        }
      />
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Share document</DialogTitle>
          <DialogDescription>
            {canManage
              ? "Invite collaborators by email and choose whether they can edit or view."
              : "People with access to this document."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {error ? <p className="text-sm text-destructive">{error}</p> : null}

          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading collaborators...</p>
          ) : (
            <div className="space-y-3">
              {owner ? (
                <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{owner.name ?? owner.email}</p>
                    <p className="truncate text-xs text-muted-foreground">{owner.email}</p>
                  </div>
                  <Badge variant="secondary">{roleLabels.OWNER}</Badge>
                </div>
              ) : null}

              {collaborators.length === 0 ? (
                <p className="text-sm text-muted-foreground">No collaborators yet.</p>
              ) : (
                <ul className="space-y-2">
                  {collaborators.map((collaborator) => (
                    <li
                      key={collaborator.userId}
                      className="flex flex-col gap-3 rounded-lg border px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {collaborator.name ?? collaborator.email}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {collaborator.email}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {canManage ? (
                          <>
                            <select
                              aria-label={`Role for ${collaborator.email}`}
                              className={cn(selectClassName, "w-[120px]")}
                              value={collaborator.role}
                              disabled={isSaving}
                              onChange={(event) => {
                                void updateCollaboratorRole(
                                  collaborator.userId,
                                  event.target.value as "EDITOR" | "VIEWER",
                                );
                              }}
                            >
                              <option value="EDITOR">Editor</option>
                              <option value="VIEWER">Viewer</option>
                            </select>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              disabled={isSaving}
                              aria-label={`Remove ${collaborator.email}`}
                              onClick={() => {
                                void removeCollaborator(collaborator.userId);
                              }}
                            >
                              <Trash2 aria-hidden />
                            </Button>
                          </>
                        ) : (
                          <Badge variant="outline">{roleLabels[collaborator.role]}</Badge>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {canManage ? (
            <form onSubmit={handleInvite} className="space-y-3 border-t pt-4">
              <p className="text-sm font-medium">Invite collaborator</p>
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_140px]">
                <Input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="editor@demo.com"
                  required
                  disabled={isSaving}
                />
                <select
                  aria-label="Collaborator role"
                  className={selectClassName}
                  value={inviteRole}
                  disabled={isSaving}
                  onChange={(event) => {
                    setInviteRole(event.target.value as "EDITOR" | "VIEWER");
                  }}
                >
                  <option value="EDITOR">Editor</option>
                  <option value="VIEWER">Viewer</option>
                </select>
              </div>
              <Button type="submit" disabled={isSaving || isLoading}>
                {isSaving ? "Saving..." : "Send invite"}
              </Button>
            </form>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
