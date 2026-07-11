import { DocumentRole } from "@prisma/client";

import { prisma } from "@/lib/db/prisma";
import type { DocumentSummary } from "@/lib/services/document-access";

export class DocumentService {
  static async create(userId: string, title: string): Promise<DocumentSummary> {
    const document = await prisma.document.create({
      data: {
        title,
        ownerId: userId,
      },
      select: {
        id: true,
        title: true,
        ownerId: true,
        contentVersion: true,
        createdAt: true,
        updatedAt: true,
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return {
      ...document,
      role: DocumentRole.OWNER,
    };
  }

  static async updateTitle(documentId: string, title: string) {
    return prisma.document.update({
      where: { id: documentId },
      data: { title },
      select: {
        id: true,
        title: true,
        ownerId: true,
        contentVersion: true,
        createdAt: true,
        updatedAt: true,
        owner: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  static async delete(documentId: string): Promise<void> {
    await prisma.document.delete({
      where: { id: documentId },
    });
  }
}

export type { DocumentSummary } from "@/lib/services/document-access";
