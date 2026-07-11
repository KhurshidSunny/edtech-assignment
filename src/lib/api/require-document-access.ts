import { DocumentRole } from "@prisma/client";

import { apiError } from "@/lib/api/response";
import {
  DocumentAccessService,
  type DocumentSummary,
} from "@/lib/services/document-access";

type DocumentAccessOptions = {
  allowViewer?: boolean;
  requireEditor?: boolean;
  requireOwner?: boolean;
};

export async function requireDocumentAccess(
  userId: string,
  documentId: string,
  options: DocumentAccessOptions = {},
): Promise<
  { document: DocumentSummary; role: DocumentRole } | { response: ReturnType<typeof apiError> }
> {
  const document = await DocumentAccessService.getByIdForUser(userId, documentId);

  if (!document) {
    return { response: apiError("NOT_FOUND", "Document not found", 404) };
  }

  if (options.requireOwner && document.role !== DocumentRole.OWNER) {
    return { response: apiError("FORBIDDEN", "Only the owner can perform this action", 403) };
  }

  if (options.requireEditor && !DocumentAccessService.canManageDocument(document.role)) {
    return { response: apiError("FORBIDDEN", "You do not have permission to edit this document", 403) };
  }

  if (options.allowViewer === false && document.role === DocumentRole.VIEWER) {
    return { response: apiError("FORBIDDEN", "Viewers cannot edit documents", 403) };
  }

  return { document, role: document.role };
}
