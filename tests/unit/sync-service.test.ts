import { Prisma } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { prisma } from "@/lib/db/prisma";
import { SyncService } from "@/lib/services/sync-service";
import { MAX_SYNC_UPDATE_BYTES } from "@/lib/validators/sync";

vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    $transaction: vi.fn(),
    syncOperation: {
      create: vi.fn(),
    },
    document: {
      update: vi.fn(),
    },
  },
}));

describe("SyncService.validateUpdateSize", () => {
  it("rejects empty updates", () => {
    const emptyUpdate = Buffer.from([]).toString("base64");
    expect(SyncService.validateUpdateSize(emptyUpdate)).toBeNull();
  });

  it("rejects updates larger than the sync payload limit", () => {
    const oversized = Buffer.alloc(MAX_SYNC_UPDATE_BYTES + 1, 1).toString("base64");
    expect(SyncService.validateUpdateSize(oversized)).toBeNull();
  });

  it("accepts valid updates within the payload limit", () => {
    const validUpdate = Buffer.from([1, 2, 3, 4]).toString("base64");
    const result = SyncService.validateUpdateSize(validUpdate);

    expect(result).toBeInstanceOf(Uint8Array);
    expect(result?.length).toBe(4);
  });
});

describe("SyncService.pushUpdate", () => {
  beforeEach(() => {
    vi.mocked(prisma.$transaction).mockReset();
  });

  it("returns duplicate true when the same client clock is pushed twice", async () => {
    vi.mocked(prisma.$transaction).mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
        code: "P2002",
        clientVersion: "test",
      }),
    );

    const result = await SyncService.pushUpdate(
      "doc-1",
      "client-1",
      "42",
      new Uint8Array([9, 9, 9]),
    );

    expect(result).toEqual({
      acked: true,
      clock: "42",
      duplicate: true,
    });
  });

  it("returns duplicate false when the push succeeds", async () => {
    vi.mocked(prisma.$transaction).mockResolvedValue([]);

    const result = await SyncService.pushUpdate(
      "doc-1",
      "client-1",
      "7",
      new Uint8Array([1]),
    );

    expect(result).toEqual({
      acked: true,
      clock: "7",
      duplicate: false,
    });
  });
});
