import Link from "next/link";
import { FileText } from "lucide-react";

import { auth } from "@/lib/auth/auth";
import { Badge } from "@/components/ui/badge";
import { HeaderActions } from "@/components/layout/header-actions";
import { APP_NAME } from "@/lib/constants/app";

export async function SiteHeader() {
  const session = await auth();

  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-auto min-h-14 max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:h-14 sm:flex-nowrap sm:px-6 sm:py-0">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <FileText className="size-5 text-primary" aria-hidden />
          <span>{APP_NAME}</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <Badge variant="secondary" className="hidden sm:inline-flex">
            Local-first
          </Badge>
          <HeaderActions user={session?.user} />
        </div>
      </div>
    </header>
  );
}
