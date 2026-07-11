import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db/prisma";
import type { AuditAction } from "@/types";

export class AuditService {
  static async log(input: {
    documentId: string;
    userId: string;
    action: AuditAction;
    metadata?: Record<string, string | number | boolean | null>;
  }): Promise<void> {
    await prisma.auditLog.create({
      data: {
        documentId: input.documentId,
        userId: input.userId,
        action: input.action,
        metadata: input.metadata as Prisma.InputJsonValue | undefined,
      },
    });
  }
}
