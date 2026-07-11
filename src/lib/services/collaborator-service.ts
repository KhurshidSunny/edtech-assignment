import { DocumentRole } from "@prisma/client";

import { prisma } from "@/lib/db/prisma";
import type { AuditAction } from "@/types";

export type CollaboratorSummary = {
  userId: string;
  email: string;
  name: string | null;
  role: DocumentRole;
  createdAt: Date;
};

export type DocumentCollaboratorsResult = {
  owner: {
    id: string;
    email: string;
    name: string | null;
  };
  collaborators: CollaboratorSummary[];
};

export class CollaboratorService {
  static async list(documentId: string): Promise<DocumentCollaboratorsResult | null> {
    const document = await prisma.document.findUnique({
      where: { id: documentId },
      select: {
        owner: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
        collaborators: {
          orderBy: { createdAt: "asc" },
          select: {
            role: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                email: true,
                name: true,
              },
            },
          },
        },
      },
    });

    if (!document) {
      return null;
    }

    return {
      owner: document.owner,
      collaborators: document.collaborators.map((entry) => ({
        userId: entry.user.id,
        email: entry.user.email,
        name: entry.user.name,
        role: entry.role,
        createdAt: entry.createdAt,
      })),
    };
  }

  static async addByEmail(
    documentId: string,
    ownerId: string,
    email: string,
    role: DocumentRole,
  ): Promise<CollaboratorSummary> {
    const normalizedEmail = email.toLowerCase();

    const document = await prisma.document.findUnique({
      where: { id: documentId },
      select: { ownerId: true },
    });

    if (!document) {
      throw new Error("DOCUMENT_NOT_FOUND");
    }

    if (document.ownerId !== ownerId) {
      throw new Error("FORBIDDEN");
    }

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      throw new Error("USER_NOT_FOUND");
    }

    if (user.id === document.ownerId) {
      throw new Error("OWNER_CANNOT_BE_COLLABORATOR");
    }

    const collaborator = await prisma.documentCollaborator.upsert({
      where: {
        documentId_userId: {
          documentId,
          userId: user.id,
        },
      },
      update: { role },
      create: {
        documentId,
        userId: user.id,
        role,
      },
      select: {
        role: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
      },
    });

    await this.writeAuditLog(documentId, ownerId, "COLLABORATOR_ADDED", {
      targetUserId: user.id,
      email: user.email,
      role,
    });

    return {
      userId: collaborator.user.id,
      email: collaborator.user.email,
      name: collaborator.user.name,
      role: collaborator.role,
      createdAt: collaborator.createdAt,
    };
  }

  static async updateRole(
    documentId: string,
    ownerId: string,
    targetUserId: string,
    role: DocumentRole,
  ): Promise<CollaboratorSummary> {
    const document = await prisma.document.findUnique({
      where: { id: documentId },
      select: { ownerId: true },
    });

    if (!document) {
      throw new Error("DOCUMENT_NOT_FOUND");
    }

    if (document.ownerId !== ownerId) {
      throw new Error("FORBIDDEN");
    }

    if (targetUserId === document.ownerId) {
      throw new Error("CANNOT_UPDATE_OWNER");
    }

    try {
      const collaborator = await prisma.documentCollaborator.update({
        where: {
          documentId_userId: {
            documentId,
            userId: targetUserId,
          },
        },
        data: { role },
        select: {
          role: true,
          createdAt: true,
          user: {
            select: {
              id: true,
              email: true,
              name: true,
            },
          },
        },
      });

      await this.writeAuditLog(documentId, ownerId, "COLLABORATOR_ROLE_CHANGED", {
        targetUserId,
        role,
      });

      return {
        userId: collaborator.user.id,
        email: collaborator.user.email,
        name: collaborator.user.name,
        role: collaborator.role,
        createdAt: collaborator.createdAt,
      };
    } catch {
      throw new Error("COLLABORATOR_NOT_FOUND");
    }
  }

  static async remove(
    documentId: string,
    ownerId: string,
    targetUserId: string,
  ): Promise<void> {
    const document = await prisma.document.findUnique({
      where: { id: documentId },
      select: { ownerId: true },
    });

    if (!document) {
      throw new Error("DOCUMENT_NOT_FOUND");
    }

    if (document.ownerId !== ownerId) {
      throw new Error("FORBIDDEN");
    }

    if (targetUserId === document.ownerId) {
      throw new Error("CANNOT_REMOVE_OWNER");
    }

    try {
      await prisma.documentCollaborator.delete({
        where: {
          documentId_userId: {
            documentId,
            userId: targetUserId,
          },
        },
      });

      await this.writeAuditLog(documentId, ownerId, "COLLABORATOR_REMOVED", {
        targetUserId,
      });
    } catch {
      throw new Error("COLLABORATOR_NOT_FOUND");
    }
  }

  private static async writeAuditLog(
    documentId: string,
    userId: string,
    action: AuditAction,
    metadata: Record<string, string>,
  ): Promise<void> {
    await prisma.auditLog.create({
      data: {
        documentId,
        userId,
        action,
        metadata,
      },
    });
  }
}
