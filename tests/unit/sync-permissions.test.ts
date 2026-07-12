import { DocumentRole } from "@prisma/client";
import * as Y from "yjs";
import { describe, expect, it } from "vitest";

import { DocumentAccessService } from "@/lib/services/document-access";

describe("sync permissions", () => {
  it("treats viewer role as read-only for sync pushes", () => {
    expect(DocumentAccessService.canEditContent(DocumentRole.VIEWER)).toBe(false);
  });

  it("allows owner and editor roles to push sync updates", () => {
    expect(DocumentAccessService.canEditContent(DocumentRole.OWNER)).toBe(true);
    expect(DocumentAccessService.canEditContent(DocumentRole.EDITOR)).toBe(true);
  });
});

describe("Yjs merge determinism", () => {
  it("converges to the same state after exchanging concurrent edits", () => {
    const baseDoc = new Y.Doc();
    baseDoc.getText("shared").insert(0, "base");
    const baseUpdate = Y.encodeStateAsUpdate(baseDoc);

    const docA = new Y.Doc();
    const docB = new Y.Doc();
    Y.applyUpdate(docA, baseUpdate);
    Y.applyUpdate(docB, baseUpdate);

    docA.getText("shared").insert(4, "A");
    docB.getText("shared").insert(4, "B");

    const deltaA = Y.encodeStateAsUpdate(docA, Y.encodeStateVector(docB));
    const deltaB = Y.encodeStateAsUpdate(docB, Y.encodeStateVector(docA));

    Y.applyUpdate(docA, deltaB);
    Y.applyUpdate(docB, deltaA);

    const mergedTextA = docA.getText("shared").toString();
    const mergedTextB = docB.getText("shared").toString();

    expect(mergedTextA).toBe(mergedTextB);
    expect(mergedTextA).toContain("base");
    expect(mergedTextA).toContain("A");
    expect(mergedTextA).toContain("B");
    expect(Y.encodeStateAsUpdate(docA)).toEqual(Y.encodeStateAsUpdate(docB));
  });
});
