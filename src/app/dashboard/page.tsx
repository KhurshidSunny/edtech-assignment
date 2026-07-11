import { auth } from "@/lib/auth/auth";
import { DocumentList } from "@/components/documents/document-list";
import { DocumentAccessService } from "@/lib/services/document-service";

export default async function DashboardPage() {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return null;
  }

  const documents = await DocumentAccessService.listForUser(userId);
  const userName = session.user?.name ?? session.user?.email ?? "User";

  return <DocumentList documents={documents} userName={userName} />;
}
