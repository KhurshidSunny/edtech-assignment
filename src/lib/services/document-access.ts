import { DocumentRole } from "@prisma/client";

import { prisma } from "@/lib/db/prisma";

export const documentSummarySelect = {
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
} as const;

export type DocumentSummary = {
  id: string;
  title: string;
  ownerId: string;
  contentVersion: number;
  createdAt: Date;
  updatedAt: Date;
  role: DocumentRole;
  owner: {
    id: string;
    name: string | null;
    email: string;
  };
};

export class DocumentAccessService {
  static canEditContent(role: DocumentRole): boolean {
    return role === DocumentRole.OWNER || role === DocumentRole.EDITOR;
  }

  static canManageDocument(role: DocumentRole): boolean {
    return role === DocumentRole.OWNER || role === DocumentRole.EDITOR;
  }

  static canDeleteDocument(role: DocumentRole): boolean {
    return role === DocumentRole.OWNER;
  }

  static canManageCollaborators(role: DocumentRole): boolean {
    return role === DocumentRole.OWNER;
  }

  static async getUserRole(userId: string, documentId: string): Promise<DocumentRole | null> {
    const document = await prisma.document.findUnique({
      where: { id: documentId },
      select: {
        ownerId: true,
        collaborators: {
          where: { userId },
          select: { role: true },
        },
      },
    });

    if (!document) {
      return null;
    }

    if (document.ownerId === userId) {
      return DocumentRole.OWNER;
    }

    return document.collaborators[0]?.role ?? null;
  }

  static async listForUser(userId: string): Promise<DocumentSummary[]> {
    const documents = await prisma.document.findMany({
      where: {
        OR: [{ ownerId: userId }, { collaborators: { some: { userId } } }],
      },
      orderBy: { updatedAt: "desc" },
      select: {
        ...documentSummarySelect,
        collaborators: {
          where: { userId },
          select: { role: true },
        },
      },
    });

    return documents.map((document) => ({
      id: document.id,
      title: document.title,
      ownerId: document.ownerId,
      contentVersion: document.contentVersion,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
      owner: document.owner,
      role:
        document.ownerId === userId
          ? DocumentRole.OWNER
          : (document.collaborators[0]?.role ?? DocumentRole.VIEWER),
    }));
  }

  static async getByIdForUser(
    userId: string,
    documentId: string,
  ): Promise<DocumentSummary | null> {
    const role = await this.getUserRole(userId, documentId);

    if (!role) {
      return null;
    }

    const document = await prisma.document.findUnique({
      where: { id: documentId },
      select: documentSummarySelect,
    });

    if (!document) {
      return null;
    }

    return {
      ...document,
      role,
    };
  }
}
