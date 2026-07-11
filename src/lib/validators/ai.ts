import { z } from "zod";

export const MAX_SUMMARIZE_TEXT_LENGTH = 4000;

export const summarizeSchema = z.object({
  text: z.string().trim().min(1).max(MAX_SUMMARIZE_TEXT_LENGTH),
});

export type SummarizeInput = z.infer<typeof summarizeSchema>;
