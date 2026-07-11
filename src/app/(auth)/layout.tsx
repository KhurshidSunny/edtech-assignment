import { redirect } from "next/navigation";

import { auth } from "@/lib/auth/auth";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  // Signed-in users should not see login or register pages
  if (session?.user) {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-12 sm:px-6">
      {children}
    </div>
  );
}
