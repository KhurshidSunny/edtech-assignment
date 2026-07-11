import { z } from "zod";

export const MAX_SYNC_UPDATE_BYTES = 256 * 1024;

export const pushSyncSchema = z.object({
  clientId: z.string().trim().min(1).max(128),
  clock: z.string().regex(/^\d+$/, "Clock must be a non-negative integer string"),
  update: z.string().trim().min(1),
});

export const pullSyncQuerySchema = z.object({
  stateVector: z.string().trim().min(1).optional(),
});

export type PushSyncInput = z.infer<typeof pushSyncSchema>;
