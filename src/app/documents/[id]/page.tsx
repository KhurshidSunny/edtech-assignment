import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { DocumentEditor } from "@/components/editor/document-editor";
import { ShareDocumentDialog } from "@/components/documents/share-document-dialog";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { auth } from "@/lib/auth/auth";
import {
  DocumentAccessService,
  type DocumentSummary,
} from "@/lib/services/document-access";
import { cn } from "@/lib/utils";

type DocumentPageProps = {
  params: Promise<{ id: string }>;
};

const roleLabels: Record<DocumentSummary["role"], string> = {
  OWNER: "Owner",
  EDITOR: "Editor",
  VIEWER: "Viewer",
};

export default async function DocumentPage({ params }: DocumentPageProps) {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    redirect("/login");
  }

  const { id } = await params;
  const document = await DocumentAccessService.getByIdForUser(userId, id);

  if (!document) {
    notFound();
  }

  const canEdit = DocumentAccessService.canEditContent(document.role);
  const canManageCollaborators = DocumentAccessService.canManageCollaborators(document.role);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-3">
          <Link
            href="/dashboard"
            className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "w-fit")}
          >
            <ArrowLeft aria-hidden />
            Back to dashboard
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{document.title}</h1>
            <Badge variant={document.role === "VIEWER" ? "outline" : "secondary"}>
              {roleLabels[document.role]}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Owned by {document.owner.name ?? document.owner.email}
            {!canEdit ? " · Read-only access" : null}
          </p>
        </div>

        <ShareDocumentDialog documentId={document.id} canManage={canManageCollaborators} />
      </div>

      <DocumentEditor documentId={document.id} canEdit={canEdit} />
    </div>
  );
}
