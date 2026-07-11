"use client";

import { CloudOff, Loader2, RefreshCw, Wifi } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { useSyncStatus } from "@/hooks/use-sync-status";

type SyncStatusBadgeProps = {
  documentId: string;
  canEdit: boolean;
};

const statusConfig = {
  online: {
    label: "Online",
    variant: "secondary" as const,
    icon: Wifi,
  },
  offline: {
    label: "Offline",
    variant: "outline" as const,
    icon: CloudOff,
  },
  syncing: {
    label: "Syncing",
    variant: "default" as const,
    icon: Loader2,
  },
  error: {
    label: "Sync error",
    variant: "destructive" as const,
    icon: RefreshCw,
  },
};

export function SyncStatusBadge({ documentId, canEdit }: SyncStatusBadgeProps) {
  const status = useSyncStatus(documentId, canEdit);
  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <Badge variant={config.variant} className="gap-1.5">
      <Icon aria-hidden className={status === "syncing" ? "animate-spin" : undefined} />
      {config.label}
    </Badge>
  );
}
