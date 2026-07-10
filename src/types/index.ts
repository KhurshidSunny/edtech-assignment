export type DocumentRole = "OWNER" | "EDITOR" | "VIEWER";

export type SyncStatus = "online" | "offline" | "syncing" | "error";

export type AuditAction =
  | "VERSION_CREATED"
  | "VERSION_RESTORED"
  | "COLLABORATOR_ADDED"
  | "COLLABORATOR_REMOVED"
  | "COLLABORATOR_ROLE_CHANGED"
  | "SYNC_REJECTED";
