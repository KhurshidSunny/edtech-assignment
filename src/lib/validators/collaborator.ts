import { z } from "zod";

export const collaboratorRoleSchema = z.enum(["EDITOR", "VIEWER"]);

export const addCollaboratorSchema = z.object({
  email: z.string().trim().email("Invalid email address"),
  role: collaboratorRoleSchema,
});

export const updateCollaboratorSchema = z.object({
  role: collaboratorRoleSchema,
});

export type AddCollaboratorInput = z.infer<typeof addCollaboratorSchema>;
export type UpdateCollaboratorInput = z.infer<typeof updateCollaboratorSchema>;
