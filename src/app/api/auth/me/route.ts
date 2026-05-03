import type { NextRequest } from "next/server";
import { ok } from "@/lib/api";
import { authenticate, resolveUserPermissions } from "@/lib/permissions";

export async function GET(request: NextRequest) {
  const auth = await authenticate(request);
  if ("error" in auth) return auth.error;
  const permissions = [...(await resolveUserPermissions(auth.user.userId))];
  return ok({ user: auth.user, permissions });
}
