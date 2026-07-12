"use client";

import { useCallback, useEffect, useState } from "react";

import type {
  CollaboratorSummary,
  DocumentCollaboratorsResult,
} from "@/lib/services/collaborator-service";

type UseCollaboratorsResult = {
  owner: DocumentCollaboratorsResult["owner"] | null;
  collaborators: CollaboratorSummary[];
  isLoading: boolean;
  isSaving: boolean;
  error: string;
  refresh: () => Promise<void>;
  addCollaborator: (email: string, role: "EDITOR" | "VIEWER") => Promise<boolean>;
  updateCollaboratorRole: (userId: string, role: "EDITOR" | "VIEWER") => Promise<boolean>;
  removeCollaborator: (userId: string) => Promise<boolean>;
};

async function fetchCollaborators(documentId: string): Promise<{
  owner: DocumentCollaboratorsResult["owner"] | null;
  collaborators: CollaboratorSummary[];
  error: string;
}> {
  const response = await fetch(`/api/documents/${documentId}/collaborators`);
  const data: DocumentCollaboratorsResult & { error?: { message: string } } =
    await response.json();

  if (!response.ok) {
    return {
      owner: null,
      collaborators: [],
      error: data.error?.message ?? "Could not load collaborators",
    };
  }

  return {
    owner: data.owner,
    collaborators: data.collaborators ?? [],
    error: "",
  };
}

export function useCollaborators(documentId: string): UseCollaboratorsResult {
  const [owner, setOwner] = useState<DocumentCollaboratorsResult["owner"] | null>(null);
  const [collaborators, setCollaborators] = useState<CollaboratorSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError("");

    const result = await fetchCollaborators(documentId);
    setOwner(result.owner);
    setCollaborators(result.collaborators);
    setError(result.error);
    setIsLoading(false);
  }, [documentId]);

  useEffect(() => {
    let cancelled = false;

    async function loadCollaborators() {
      const result = await fetchCollaborators(documentId);

      if (cancelled) {
        return;
      }

      setOwner(result.owner);
      setCollaborators(result.collaborators);
      setError(result.error);
      setIsLoading(false);
    }

    void loadCollaborators();

    return () => {
      cancelled = true;
    };
  }, [documentId]);

  const addCollaborator = useCallback(
    async (email: string, role: "EDITOR" | "VIEWER"): Promise<boolean> => {
      setIsSaving(true);
      setError("");

      const response = await fetch(`/api/documents/${documentId}/collaborators`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role }),
      });

      const data: { error?: { message: string } } = await response.json();

      if (!response.ok) {
        setError(data.error?.message ?? "Could not add collaborator");
        setIsSaving(false);
        return false;
      }

      await refresh();
      setIsSaving(false);
      return true;
    },
    [documentId, refresh],
  );

  const updateCollaboratorRole = useCallback(
    async (userId: string, role: "EDITOR" | "VIEWER"): Promise<boolean> => {
      setIsSaving(true);
      setError("");

      const response = await fetch(`/api/documents/${documentId}/collaborators/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });

      const data: { error?: { message: string } } = await response.json();

      if (!response.ok) {
        setError(data.error?.message ?? "Could not update collaborator");
        setIsSaving(false);
        return false;
      }

      await refresh();
      setIsSaving(false);
      return true;
    },
    [documentId, refresh],
  );

  const removeCollaborator = useCallback(
    async (userId: string): Promise<boolean> => {
      setIsSaving(true);
      setError("");

      const response = await fetch(`/api/documents/${documentId}/collaborators/${userId}`, {
        method: "DELETE",
      });

      const data: { error?: { message: string } } = await response.json();

      if (!response.ok) {
        setError(data.error?.message ?? "Could not remove collaborator");
        setIsSaving(false);
        return false;
      }

      await refresh();
      setIsSaving(false);
      return true;
    },
    [documentId, refresh],
  );

  return {
    owner,
    collaborators,
    isLoading,
    isSaving,
    error,
    refresh,
    addCollaborator,
    updateCollaboratorRole,
    removeCollaborator,
  };
}
