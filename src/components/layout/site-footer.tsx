import Link from "next/link";

import { AUTHOR } from "@/lib/constants/app";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t bg-muted/40">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          Built by <span className="font-medium text-foreground">{AUTHOR.name}</span>
        </p>
        <nav aria-label="Author links" className="flex flex-wrap gap-4">
          <Link
            href={AUTHOR.portfolio}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground"
          >
            Portfolio
          </Link>
          <Link
            href={AUTHOR.github}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground"
          >
            GitHub
          </Link>
          <Link
            href={AUTHOR.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground"
          >
            LinkedIn
          </Link>
        </nav>
      </div>
    </footer>
  );
}
