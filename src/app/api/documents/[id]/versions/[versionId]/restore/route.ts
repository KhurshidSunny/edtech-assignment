import { apiError, apiSuccess } from "@/lib/api/response";
import { requireDocumentAccess } from "@/lib/api/require-document-access";
import { requireUserId } from "@/lib/api/require-user";
import { VersionService } from "@/lib/services/version-service";
import { restoreVersionSchema } from "@/lib/validators/version";

type RouteContext = {
  params: Promise<{ id: string; versionId: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const authResult = await requireUserId();
  if ("response" in authResult) {
    return authResult.response;
  }

  const { id, versionId } = await context.params;
  const access = await requireDocumentAccess(authResult.userId, id, {
    requireEditor: true,
  });

  if ("response" in access) {
    return access.response;
  }

  try {
    const body: unknown = await request.json();
    const parsed = restoreVersionSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid input",
        400,
      );
    }

    const currentSnapshot = VersionService.validateSnapshotSize(parsed.data.currentSnapshot);

    if (!currentSnapshot) {
      return apiError("VALIDATION_ERROR", "Current snapshot payload is invalid or too large", 400);
    }

    const result = await VersionService.restore(id, versionId, authResult.userId, currentSnapshot);

    if (!result) {
      return apiError("NOT_FOUND", "Version not found", 404);
    }

    return apiSuccess(result);
  } catch {
    return apiError("INTERNAL_ERROR", "Could not restore document version", 500);
  }
}
