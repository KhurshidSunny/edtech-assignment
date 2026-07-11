import { auth } from "@/lib/auth/auth";
import { apiError } from "@/lib/api/response";

export async function requireUserId(): Promise<
  { userId: string } | { response: ReturnType<typeof apiError> }
> {
  const session = await auth();

  if (!session?.user?.id) {
    return { response: apiError("UNAUTHORIZED", "Sign in required", 401) };
  }

  return { userId: session.user.id };
}
