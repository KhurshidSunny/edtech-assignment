import { z } from "zod";

export const MAX_VERSION_SNAPSHOT_BYTES = 1024 * 1024;

export const createVersionSchema = z.object({
  label: z.string().trim().max(120).optional(),
  snapshot: z.string().trim().min(1),
});

export type CreateVersionInput = z.infer<typeof createVersionSchema>;
