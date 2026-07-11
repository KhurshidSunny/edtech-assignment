import { prisma } from "@/lib/db/prisma";
import { AuditService } from "@/lib/services/audit-service";
import { MAX_VERSION_SNAPSHOT_BYTES } from "@/lib/validators/version";

export type VersionSummary = {
  id: string;
  label: string | null;
  createdAt: Date;
  createdBy: {
    id: string;
    name: string | null;
    email: string;
  };
};

export class VersionService {
  static validateSnapshotSize(base64Snapshot: string): Uint8Array | null {
    let snapshot: Buffer;

    try {
      snapshot = Buffer.from(base64Snapshot, "base64");
    } catch {
      return null;
    }

    if (snapshot.length === 0 || snapshot.length > MAX_VERSION_SNAPSHOT_BYTES) {
      return null;
    }

    return new Uint8Array(snapshot);
  }

  static async list(documentId: string): Promise<VersionSummary[]> {
    const versions = await prisma.documentVersion.findMany({
      where: { documentId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        label: true,
        createdAt: true,
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return versions;
  }

  static async create(
    documentId: string,
    userId: string,
    label: string | undefined,
    snapshot: Uint8Array,
  ): Promise<VersionSummary> {
    const version = await prisma.documentVersion.create({
      data: {
        documentId,
        createdById: userId,
        label: label?.trim() || null,
        snapshot: Buffer.from(snapshot),
      },
      select: {
        id: true,
        label: true,
        createdAt: true,
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    await AuditService.log({
      documentId,
      userId,
      action: "VERSION_CREATED",
      metadata: {
        versionId: version.id,
        label: version.label,
      },
    });

    return version;
  }
}
