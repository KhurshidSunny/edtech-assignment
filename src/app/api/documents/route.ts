import { apiError, apiSuccess } from "@/lib/api/response";
import { requireUserId } from "@/lib/api/require-user";
import { DocumentAccessService } from "@/lib/services/document-access";
import { DocumentService } from "@/lib/services/document-service";
import { createDocumentSchema } from "@/lib/validators/document";

export async function GET() {
  const authResult = await requireUserId();
  if ("response" in authResult) {
    return authResult.response;
  }

  const documents = await DocumentAccessService.listForUser(authResult.userId);
  return apiSuccess({ documents });
}

export async function POST(request: Request) {
  const authResult = await requireUserId();
  if ("response" in authResult) {
    return authResult.response;
  }

  try {
    const body: unknown = await request.json();
    const parsed = createDocumentSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid input",
        400,
      );
    }

    const document = await DocumentService.create(authResult.userId, parsed.data.title);
    return apiSuccess({ document }, 201);
  } catch {
    return apiError("INTERNAL_ERROR", "Could not create document", 500);
  }
}
