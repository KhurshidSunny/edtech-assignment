import Dexie, { type Table } from "dexie";

export type DocumentStateRecord = {
  documentId: string;
  state: ArrayBuffer;
  updatedAt: number;
};

export type SyncQueueStatus = "pending" | "acked" | "failed";

export type SyncQueueRecord = {
  id?: number;
  documentId: string;
  clientId: string;
  clock: string;
  update: ArrayBuffer;
  status: SyncQueueStatus;
  attempts: number;
  lastAttemptAt?: number;
  createdAt: number;
};

class DocSyncDatabase extends Dexie {
  documentStates!: Table<DocumentStateRecord, string>;
  syncQueue!: Table<SyncQueueRecord, number>;

  constructor() {
    super("docsync");

    this.version(1).stores({
      documentStates: "documentId, updatedAt",
    });

    this.version(2).stores({
      documentStates: "documentId, updatedAt",
      syncQueue: "++id, documentId, status, [documentId+status], createdAt",
    });
  }
}

export const syncDb = new DocSyncDatabase();
