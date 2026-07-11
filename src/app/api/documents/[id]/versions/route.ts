import { apiError, apiSuccess } from "@/lib/api/response";
import { requireDocumentAccess } from "@/lib/api/require-document-access";
import { requireUserId } from "@/lib/api/require-user";
import { VersionService } from "@/lib/services/version-service";
import { createVersionSchema } from "@/lib/validators/version";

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

  try {
    const versions = await VersionService.list(id);
    return apiSuccess({ versions });
  } catch {
    return apiError("INTERNAL_ERROR", "Could not load document versions", 500);
  }
}

export async function POST(request: Request, context: RouteContext) {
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
    const parsed = createVersionSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid input",
        400,
      );
    }

    const snapshot = VersionService.validateSnapshotSize(parsed.data.snapshot);

    if (!snapshot) {
      return apiError("VALIDATION_ERROR", "Snapshot payload is invalid or too large", 400);
    }

    const version = await VersionService.create(
      id,
      authResult.userId,
      parsed.data.label,
      snapshot,
    );

    return apiSuccess({ version }, 201);
  } catch {
    return apiError("INTERNAL_ERROR", "Could not save document version", 500);
  }
}
