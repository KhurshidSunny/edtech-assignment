import { DocumentRole } from "@prisma/client";

import { apiError, apiSuccess } from "@/lib/api/response";
import { checkRateLimit } from "@/lib/api/rate-limit";
import { requireDocumentAccess } from "@/lib/api/require-document-access";
import { requireUserId } from "@/lib/api/require-user";
import { AuditService } from "@/lib/services/audit-service";
import { DocumentAccessService } from "@/lib/services/document-access";
import { SyncService } from "@/lib/services/sync-service";
import { pullSyncQuerySchema, pushSyncSchema } from "@/lib/validators/sync";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function enforceSyncPushRateLimit(userId: string, documentId: string) {
  return checkRateLimit(`sync-push:${userId}:${documentId}`, {
    limit: 180,
    windowMs: 60_000,
  });
}

export async function GET(request: Request, context: RouteContext) {
  const authResult = await requireUserId();
  if ("response" in authResult) {
    return authResult.response;
  }

  const { id } = await context.params;
  const access = await requireDocumentAccess(authResult.userId, id);

  if ("response" in access) {
    return access.response;
  }

  const { searchParams } = new URL(request.url);
  const parsed = pullSyncQuerySchema.safeParse({
    stateVector: searchParams.get("stateVector") ?? undefined,
  });

  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid query",
      400,
    );
  }

  try {
    const result = await SyncService.pullUpdates(id, parsed.data.stateVector);
    return apiSuccess(result);
  } catch {
    return apiError("INTERNAL_ERROR", "Could not pull sync updates", 500);
  }
}

export async function POST(request: Request, context: RouteContext) {
  const authResult = await requireUserId();
  if ("response" in authResult) {
    return authResult.response;
  }

  const { id } = await context.params;
  const rateLimit = enforceSyncPushRateLimit(authResult.userId, id);

  if (!rateLimit.success) {
    return apiError(
      "RATE_LIMITED",
      `Too many sync requests. Retry in ${rateLimit.retryAfterSeconds}s.`,
      429,
    );
  }

  const access = await requireDocumentAccess(authResult.userId, id);

  if ("response" in access) {
    return access.response;
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    body = null;
  }

  const parsed = pushSyncSchema.safeParse(body);

  if (access.role === DocumentRole.VIEWER) {
    await AuditService.log({
      documentId: id,
      userId: authResult.userId,
      action: "SYNC_REJECTED",
      metadata: {
        clientId: parsed.success ? parsed.data.clientId : "unknown",
        clock: parsed.success ? parsed.data.clock : "unknown",
      },
    });

    return apiError("FORBIDDEN", "Viewers cannot push sync updates", 403);
  }

  if (!DocumentAccessService.canEditContent(access.role)) {
    return apiError("FORBIDDEN", "You do not have permission to edit this document", 403);
  }

  if (!parsed.success) {
    return apiError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid input",
      400,
    );
  }

  try {
    const update = SyncService.validateUpdateSize(parsed.data.update);

    if (!update) {
      return apiError("VALIDATION_ERROR", "Update payload is invalid or too large", 400);
    }

    const result = await SyncService.pushUpdate(
      id,
      parsed.data.clientId,
      parsed.data.clock,
      update,
    );

    return apiSuccess(result);
  } catch {
    return apiError("INTERNAL_ERROR", "Could not push sync update", 500);
  }
}
