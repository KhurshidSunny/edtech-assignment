import { Prisma } from "@prisma/client";
import * as Y from "yjs";

import { prisma } from "@/lib/db/prisma";
import { base64ToUint8Array, uint8ArrayToBase64 } from "@/lib/sync/encoding";
import { MAX_SYNC_UPDATE_BYTES } from "@/lib/validators/sync";

export type SyncPushResult = {
  acked: true;
  clock: string;
  duplicate: boolean;
};

export type SyncPullResult = {
  updates: string[];
};

export class SyncService {
  static validateUpdateSize(base64Update: string): Uint8Array | null {
    let update: Buffer;

    try {
      update = Buffer.from(base64Update, "base64");
    } catch {
      return null;
    }

    if (update.length === 0 || update.length > MAX_SYNC_UPDATE_BYTES) {
      return null;
    }

    return new Uint8Array(update);
  }

  static async pushUpdate(
    documentId: string,
    clientId: string,
    clock: string,
    update: Uint8Array,
  ): Promise<SyncPushResult> {
    try {
      await prisma.$transaction([
        prisma.syncOperation.create({
          data: {
            documentId,
            clientId,
            clock: BigInt(clock),
            update: Buffer.from(update),
          },
        }),
        prisma.document.update({
          where: { id: documentId },
          data: {
            contentVersion: { increment: 1 },
          },
        }),
      ]);

      return { acked: true, clock, duplicate: false };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        return { acked: true, clock, duplicate: true };
      }

      throw error;
    }
  }

  static async pullUpdates(
    documentId: string,
    stateVectorBase64?: string,
  ): Promise<SyncPullResult> {
    const operations = await prisma.syncOperation.findMany({
      where: { documentId },
      orderBy: { createdAt: "asc" },
      select: { update: true },
    });

    if (operations.length === 0) {
      return { updates: [] };
    }

    const serverDoc = new Y.Doc();

    for (const operation of operations) {
      Y.applyUpdate(serverDoc, new Uint8Array(operation.update));
    }

    if (!stateVectorBase64) {
      const fullUpdate = Y.encodeStateAsUpdate(serverDoc);
      return { updates: [uint8ArrayToBase64(fullUpdate)] };
    }

    const stateVector = base64ToUint8Array(stateVectorBase64);
    const diffUpdate = Y.encodeStateAsUpdate(serverDoc, stateVector);

    if (diffUpdate.length === 0) {
      return { updates: [] };
    }

    return { updates: [uint8ArrayToBase64(diffUpdate)] };
  }
}
