import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { APP_DESCRIPTION, APP_NAME } from "@/lib/constants/app";

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-12 sm:px-6">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-2xl">{APP_NAME}</CardTitle>
            <Badge>Local-first</Badge>
          </div>
          <CardDescription>{APP_DESCRIPTION}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Sign in to open your dashboard and manage shared documents.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/login" className={cn(buttonVariants())}>
              Sign in
            </Link>
            <Link href="/register" className={cn(buttonVariants({ variant: "outline" }))}>
              Create account
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
