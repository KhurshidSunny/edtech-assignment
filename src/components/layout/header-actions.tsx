"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import type { User } from "next-auth";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type HeaderActionsProps = {
  user: User | undefined;
};

export function HeaderActions({ user }: HeaderActionsProps) {
  if (user) {
    return (
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Link
          href="/dashboard"
          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        >
          Dashboard
        </Link>
        <button
          type="button"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
          onClick={() => signOut({ callbackUrl: "/" })}
        >
          Sign out
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <Link href="/login" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
        Sign in
      </Link>
      <Link href="/register" className={cn(buttonVariants({ size: "sm" }))}>
        Register
      </Link>
    </div>
  );
}
