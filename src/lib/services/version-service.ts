import { prisma } from "@/lib/db/prisma";
import { arrayBufferToBase64 } from "@/lib/sync/encoding";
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

export type VersionDetail = VersionSummary & {
  snapshot: string;
};

export type RestoreVersionResult = {
  snapshot: string;
  backupVersion: VersionSummary | null;
  restoredVersion: VersionSummary;
  skippedBackup: boolean;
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

  static async getById(documentId: string, versionId: string): Promise<VersionDetail | null> {
    const version = await prisma.documentVersion.findFirst({
      where: {
        id: versionId,
        documentId,
      },
      select: {
        id: true,
        label: true,
        createdAt: true,
        snapshot: true,
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!version) {
      return null;
    }

    return {
      id: version.id,
      label: version.label,
      createdAt: version.createdAt,
      createdBy: version.createdBy,
      snapshot: arrayBufferToBase64(
        version.snapshot.buffer.slice(
          version.snapshot.byteOffset,
          version.snapshot.byteOffset + version.snapshot.byteLength,
        ),
      ),
    };
  }

  static async create(
    documentId: string,
    userId: string,
    label: string | undefined,
    snapshot: Uint8Array,
    parentVersionId?: string,
  ): Promise<VersionSummary> {
    const version = await prisma.documentVersion.create({
      data: {
        documentId,
        createdById: userId,
        label: label?.trim() || null,
        snapshot: Buffer.from(snapshot),
        parentVersionId,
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

  static async restore(
    documentId: string,
    versionId: string,
    userId: string,
    currentSnapshot: Uint8Array,
  ): Promise<RestoreVersionResult | null> {
    const targetVersion = await prisma.documentVersion.findFirst({
      where: {
        id: versionId,
        documentId,
      },
      select: {
        id: true,
        label: true,
        createdAt: true,
        snapshot: true,
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!targetVersion) {
      return null;
    }

    const snapshotsMatch =
      currentSnapshot.length === targetVersion.snapshot.length &&
      Buffer.from(currentSnapshot).equals(Buffer.from(targetVersion.snapshot));

    let backupVersion: VersionSummary | null = null;

    if (!snapshotsMatch) {
      const recentBackup = await prisma.documentVersion.findFirst({
        where: {
          documentId,
          label: "Before restore",
          parentVersionId: versionId,
          createdAt: {
            gte: new Date(Date.now() - 30_000),
          },
        },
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

      if (recentBackup) {
        backupVersion = recentBackup;
      } else {
        backupVersion = await this.create(
          documentId,
          userId,
          "Before restore",
          currentSnapshot,
          versionId,
        );
      }
    }

    await AuditService.log({
      documentId,
      userId,
      action: "VERSION_RESTORED",
      metadata: {
        versionId,
        backupVersionId: backupVersion?.id ?? null,
        skippedBackup: snapshotsMatch,
      },
    });

    return {
      snapshot: arrayBufferToBase64(
        targetVersion.snapshot.buffer.slice(
          targetVersion.snapshot.byteOffset,
          targetVersion.snapshot.byteOffset + targetVersion.snapshot.byteLength,
        ),
      ),
      backupVersion,
      restoredVersion: {
        id: targetVersion.id,
        label: targetVersion.label,
        createdAt: targetVersion.createdAt,
        createdBy: targetVersion.createdBy,
      },
      skippedBackup: snapshotsMatch,
    };
  }
}
