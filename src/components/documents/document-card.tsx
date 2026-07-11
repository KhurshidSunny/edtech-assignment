import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { DocumentSummary } from "@/lib/services/document-service";

type DocumentCardProps = {
  document: DocumentSummary;
};

const roleLabels = {
  OWNER: "Owner",
  EDITOR: "Editor",
  VIEWER: "Viewer",
} as const;

function formatUpdatedAt(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
}

export function DocumentCard({ document }: DocumentCardProps) {
  const ownerLabel = document.owner.name ?? document.owner.email;

  return (
    <Card className="h-full">
      <CardHeader className="gap-3">
        <div className="flex items-start justify-between gap-3">
          <CardTitle className="line-clamp-2 text-lg">{document.title}</CardTitle>
          <Badge variant={document.role === "VIEWER" ? "outline" : "secondary"}>
            {roleLabels[document.role]}
          </Badge>
        </div>
        <CardDescription>Owned by {ownerLabel}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Updated {formatUpdatedAt(document.updatedAt)}
        </p>
      </CardContent>
    </Card>
  );
}
