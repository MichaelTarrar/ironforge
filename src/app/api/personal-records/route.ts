import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { ok } from "@/lib/api";
import { guard, hasManagementRole, resolveUserRoleNames } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "workout:log_session");
  if ("error" in auth) return auth.error;
  const roleNames = await resolveUserRoleNames(auth.user.userId);
  if (hasManagementRole(roleNames)) {
    return NextResponse.json({ error: "Coaches and admins cannot track personal records in this account. Use a separate athlete account." }, { status: 403 });
  }
  const records = await prisma.personalRecord.findMany({
    where: { userId: auth.user.userId },
    include: { exercise: true },
    orderBy: { achievedAt: "desc" },
  });
  return ok({ records });
}
