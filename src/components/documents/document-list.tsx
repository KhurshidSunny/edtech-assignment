import { FileText } from "lucide-react";

import { CreateDocumentDialog } from "@/components/documents/create-document-dialog";
import { DocumentCard } from "@/components/documents/document-card";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { DocumentSummary } from "@/lib/services/document-service";

type DocumentListProps = {
  documents: DocumentSummary[];
  userName: string;
};

export function DocumentList({ documents, userName }: DocumentListProps) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Welcome back, {userName}.</p>
        </div>
        <CreateDocumentDialog />
      </div>

      {documents.length === 0 ? (
        <Card className="border-dashed">
          <CardHeader className="items-center text-center">
            <div className="mb-2 flex size-12 items-center justify-center rounded-full bg-muted">
              <FileText className="size-5 text-muted-foreground" aria-hidden />
            </div>
            <CardTitle>No documents yet</CardTitle>
            <CardDescription>
              Create your first document to start editing and sharing.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center pb-8">
            <CreateDocumentDialog />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {documents.map((document) => (
            <DocumentCard key={document.id} document={document} />
          ))}
        </div>
      )}
    </div>
  );
}
