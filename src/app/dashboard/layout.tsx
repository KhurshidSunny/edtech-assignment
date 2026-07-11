import { redirect } from "next/navigation";

import { auth } from "@/lib/auth/auth";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  // Server-side guard for dashboard routes
  if (!session?.user) {
    redirect("/login");
  }

  return <>{children}</>;
}
