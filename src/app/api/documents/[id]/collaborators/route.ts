import { DocumentRole } from "@prisma/client";

import { apiError, apiSuccess } from "@/lib/api/response";
import { requireUserId } from "@/lib/api/require-user";
import { CollaboratorService } from "@/lib/services/collaborator-service";
import { DocumentAccessService } from "@/lib/services/document-service";
import { addCollaboratorSchema } from "@/lib/validators/collaborator";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function mapCollaboratorError(error: unknown) {
  if (!(error instanceof Error)) {
    return apiError("INTERNAL_ERROR", "Could not update collaborators", 500);
  }

  switch (error.message) {
    case "DOCUMENT_NOT_FOUND":
      return apiError("NOT_FOUND", "Document not found", 404);
    case "USER_NOT_FOUND":
      return apiError("NOT_FOUND", "User with that email was not found", 404);
    case "OWNER_CANNOT_BE_COLLABORATOR":
      return apiError("BAD_REQUEST", "The document owner is already a member", 400);
    case "FORBIDDEN":
      return apiError("FORBIDDEN", "Only the owner can manage collaborators", 403);
    default:
      return apiError("INTERNAL_ERROR", "Could not update collaborators", 500);
  }
}

export async function GET(_request: Request, context: RouteContext) {
  const authResult = await requireUserId();
  if ("response" in authResult) {
    return authResult.response;
  }

  const { id } = await context.params;
  const role = await DocumentAccessService.getUserRole(authResult.userId, id);

  if (!role) {
    return apiError("NOT_FOUND", "Document not found", 404);
  }

  const result = await CollaboratorService.list(id);

  if (!result) {
    return apiError("NOT_FOUND", "Document not found", 404);
  }

  return apiSuccess(result);
}

export async function POST(request: Request, context: RouteContext) {
  const authResult = await requireUserId();
  if ("response" in authResult) {
    return authResult.response;
  }

  const { id } = await context.params;
  const role = await DocumentAccessService.getUserRole(authResult.userId, id);

  if (!role) {
    return apiError("NOT_FOUND", "Document not found", 404);
  }

  if (role !== DocumentRole.OWNER) {
    return apiError("FORBIDDEN", "Only the owner can manage collaborators", 403);
  }

  try {
    const body: unknown = await request.json();
    const parsed = addCollaboratorSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid input",
        400,
      );
    }

    const collaborator = await CollaboratorService.addByEmail(
      id,
      authResult.userId,
      parsed.data.email,
      parsed.data.role,
    );

    return apiSuccess({ collaborator }, 201);
  } catch (error: unknown) {
    return mapCollaboratorError(error);
  }
}
