import { DocumentRole } from "@prisma/client";

import { apiError, apiSuccess } from "@/lib/api/response";
import { requireUserId } from "@/lib/api/require-user";
import { DocumentAccessService, DocumentService } from "@/lib/services/document-service";
import { updateDocumentSchema } from "@/lib/validators/document";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const authResult = await requireUserId();
  if ("response" in authResult) {
    return authResult.response;
  }

  const { id } = await context.params;
  const document = await DocumentAccessService.getByIdForUser(authResult.userId, id);

  if (!document) {
    return apiError("NOT_FOUND", "Document not found", 404);
  }

  return apiSuccess({ document });
}

export async function PATCH(request: Request, context: RouteContext) {
  const authResult = await requireUserId();
  if ("response" in authResult) {
    return authResult.response;
  }

  const { id } = await context.params;
  const role = await DocumentAccessService.getUserRole(authResult.userId, id);

  if (!role) {
    return apiError("NOT_FOUND", "Document not found", 404);
  }

  // Viewers can read documents but cannot change metadata
  if (role === DocumentRole.VIEWER) {
    return apiError("FORBIDDEN", "Viewers cannot edit documents", 403);
  }

  try {
    const body: unknown = await request.json();
    const parsed = updateDocumentSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid input",
        400,
      );
    }

    const updated = await DocumentService.updateTitle(id, parsed.data.title);

    if (!updated) {
      return apiError("NOT_FOUND", "Document not found", 404);
    }

    return apiSuccess({ document: { ...updated, role } });
  } catch {
    return apiError("INTERNAL_ERROR", "Could not update document", 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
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
    return apiError("FORBIDDEN", "Only the owner can delete this document", 403);
  }

  try {
    await DocumentService.delete(id);
    return apiSuccess({ success: true });
  } catch {
    return apiError("INTERNAL_ERROR", "Could not delete document", 500);
  }
}
