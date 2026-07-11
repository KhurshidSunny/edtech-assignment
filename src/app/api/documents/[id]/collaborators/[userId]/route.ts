import { DocumentRole } from "@prisma/client";

import { apiError, apiSuccess } from "@/lib/api/response";
import { requireUserId } from "@/lib/api/require-user";
import { CollaboratorService } from "@/lib/services/collaborator-service";
import { DocumentAccessService } from "@/lib/services/document-service";
import { updateCollaboratorSchema } from "@/lib/validators/collaborator";

type RouteContext = {
  params: Promise<{ id: string; userId: string }>;
};

function mapCollaboratorError(error: unknown) {
  if (!(error instanceof Error)) {
    return apiError("INTERNAL_ERROR", "Could not update collaborator", 500);
  }

  switch (error.message) {
    case "DOCUMENT_NOT_FOUND":
    case "COLLABORATOR_NOT_FOUND":
      return apiError("NOT_FOUND", "Collaborator not found", 404);
    case "CANNOT_UPDATE_OWNER":
    case "CANNOT_REMOVE_OWNER":
      return apiError("BAD_REQUEST", "The document owner cannot be changed here", 400);
    case "FORBIDDEN":
      return apiError("FORBIDDEN", "Only the owner can manage collaborators", 403);
    default:
      return apiError("INTERNAL_ERROR", "Could not update collaborator", 500);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const authResult = await requireUserId();
  if ("response" in authResult) {
    return authResult.response;
  }

  const { id, userId: targetUserId } = await context.params;
  const role = await DocumentAccessService.getUserRole(authResult.userId, id);

  if (!role) {
    return apiError("NOT_FOUND", "Document not found", 404);
  }

  if (role !== DocumentRole.OWNER) {
    return apiError("FORBIDDEN", "Only the owner can manage collaborators", 403);
  }

  try {
    const body: unknown = await request.json();
    const parsed = updateCollaboratorSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid input",
        400,
      );
    }

    const collaborator = await CollaboratorService.updateRole(
      id,
      authResult.userId,
      targetUserId,
      parsed.data.role,
    );

    return apiSuccess({ collaborator });
  } catch (error: unknown) {
    return mapCollaboratorError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const authResult = await requireUserId();
  if ("response" in authResult) {
    return authResult.response;
  }

  const { id, userId: targetUserId } = await context.params;
  const role = await DocumentAccessService.getUserRole(authResult.userId, id);

  if (!role) {
    return apiError("NOT_FOUND", "Document not found", 404);
  }

  if (role !== DocumentRole.OWNER) {
    return apiError("FORBIDDEN", "Only the owner can manage collaborators", 403);
  }

  try {
    await CollaboratorService.remove(id, authResult.userId, targetUserId);
    return apiSuccess({ success: true });
  } catch (error: unknown) {
    return mapCollaboratorError(error);
  }
}
