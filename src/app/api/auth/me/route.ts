import type { NextRequest } from "next/server";
import { ok } from "@/lib/api";
import { authenticate, resolveUserPermissions } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await authenticate(request);
  if ("error" in auth) return auth.error;
  const [permissions, roles] = await Promise.all([
    resolveUserPermissions(auth.user.userId),
    prisma.userRole.findMany({ where: { userId: auth.user.userId }, include: { role: true } }),
  ]);
  return ok({ user: { ...auth.user, roles: roles.map((entry) => entry.role.roleName) }, permissions: [...permissions] });
}
