import type { NextRequest } from "next/server";
import { ok } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "admin:view_all_users");
  if ("error" in auth) return auth.error;
  const users = await prisma.user.findMany({
    select: {
      userId: true,
      email: true,
      username: true,
      displayName: true,
      subscriptionStatus: true,
      onboardingCompleted: true,
      isActive: true,
      userRoles: { include: { role: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  const roles = await prisma.role.findMany({ orderBy: { roleName: "asc" } });
  return ok({ users, roles });
}
