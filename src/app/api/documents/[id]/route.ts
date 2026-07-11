import { apiError, apiSuccess } from "@/lib/api/response";
import { requireDocumentAccess } from "@/lib/api/require-document-access";
import { requireUserId } from "@/lib/api/require-user";
import { DocumentService } from "@/lib/services/document-service";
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
  const access = await requireDocumentAccess(authResult.userId, id);

  if ("response" in access) {
    return access.response;
  }

  return apiSuccess({ document: access.document });
}

export async function PATCH(request: Request, context: RouteContext) {
  const authResult = await requireUserId();
  if ("response" in authResult) {
    return authResult.response;
  }

  const { id } = await context.params;
  const access = await requireDocumentAccess(authResult.userId, id, {
    requireEditor: true,
  });

  if ("response" in access) {
    return access.response;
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

    return apiSuccess({ document: { ...updated, role: access.role } });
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
  const access = await requireDocumentAccess(authResult.userId, id, {
    requireOwner: true,
  });

  if ("response" in access) {
    return access.response;
  }

  try {
    await DocumentService.delete(id);
    return apiSuccess({ success: true });
  } catch {
    return apiError("INTERNAL_ERROR", "Could not delete document", 500);
  }
}
