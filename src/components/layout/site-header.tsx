import Link from "next/link";
import { FileText } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { APP_NAME } from "@/lib/constants/app";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <FileText className="size-5 text-primary" aria-hidden />
          <span>{APP_NAME}</span>
        </Link>
        <Badge variant="secondary">Local-first</Badge>
      </div>
    </header>
  );
}
