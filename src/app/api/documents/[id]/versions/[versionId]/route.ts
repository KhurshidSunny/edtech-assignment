import { apiError, apiSuccess } from "@/lib/api/response";
import { requireDocumentAccess } from "@/lib/api/require-document-access";
import { requireUserId } from "@/lib/api/require-user";
import { VersionService } from "@/lib/services/version-service";

type RouteContext = {
  params: Promise<{ id: string; versionId: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const authResult = await requireUserId();
  if ("response" in authResult) {
    return authResult.response;
  }

  const { id, versionId } = await context.params;
  const access = await requireDocumentAccess(authResult.userId, id);

  if ("response" in access) {
    return access.response;
  }

  try {
    const version = await VersionService.getById(id, versionId);

    if (!version) {
      return apiError("NOT_FOUND", "Version not found", 404);
    }

    return apiSuccess({ version });
  } catch {
    return apiError("INTERNAL_ERROR", "Could not load document version", 500);
  }
}
