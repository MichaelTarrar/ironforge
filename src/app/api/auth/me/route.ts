import type { NextRequest } from "next/server";
import { ok } from "@/lib/api";
import { issueToken, setAuthCookie } from "@/lib/auth";
import { authenticate, resolveUserPermissions } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await authenticate(request);
  if ("error" in auth) return auth.error;
  const [permissions, roles] = await Promise.all([
    resolveUserPermissions(auth.user.userId),
    prisma.userRole.findMany({ where: { userId: auth.user.userId }, include: { role: true } }),
  ]);
  const roleNames = roles.map((entry) => entry.role.roleName);
  const permissionKeys = [...permissions];
  const token = issueToken({
    userId: auth.user.userId,
    email: auth.user.email,
    roles: roleNames,
    permissions: permissionKeys,
    subscriptionStatus: auth.user.subscriptionStatus,
    onboardingCompleted: auth.user.onboardingCompleted,
  });
  await setAuthCookie(token);
  return ok({ token, user: { ...auth.user, roles: roleNames }, permissions: permissionKeys });
}
