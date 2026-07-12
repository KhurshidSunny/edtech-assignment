import { DocumentRole } from "@prisma/client";
import { describe, expect, it } from "vitest";

import { DocumentAccessService } from "@/lib/services/document-access";

describe("DocumentAccessService permissions", () => {
  it("allows owners and editors to edit content", () => {
    expect(DocumentAccessService.canEditContent(DocumentRole.OWNER)).toBe(true);
    expect(DocumentAccessService.canEditContent(DocumentRole.EDITOR)).toBe(true);
  });

  it("blocks viewers from editing content", () => {
    expect(DocumentAccessService.canEditContent(DocumentRole.VIEWER)).toBe(false);
  });

  it("allows only owners to manage collaborators", () => {
    expect(DocumentAccessService.canManageCollaborators(DocumentRole.OWNER)).toBe(true);
    expect(DocumentAccessService.canManageCollaborators(DocumentRole.EDITOR)).toBe(false);
    expect(DocumentAccessService.canManageCollaborators(DocumentRole.VIEWER)).toBe(false);
  });

  it("allows only owners to delete documents", () => {
    expect(DocumentAccessService.canDeleteDocument(DocumentRole.OWNER)).toBe(true);
    expect(DocumentAccessService.canDeleteDocument(DocumentRole.EDITOR)).toBe(false);
    expect(DocumentAccessService.canDeleteDocument(DocumentRole.VIEWER)).toBe(false);
  });
});
