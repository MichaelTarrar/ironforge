import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { authenticate, guard, hasManagementRole, resolveUserRoleNames } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { bodyMetricSchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const auth = await authenticate(request);
  if ("error" in auth) return auth.error;
  const roleNames = await resolveUserRoleNames(auth.user.userId);
  if (hasManagementRole(roleNames)) {
    return NextResponse.json({ error: "Coaches and admins cannot track personal body metrics in this account. Use a separate athlete account." }, { status: 403 });
  }
  const metrics = await prisma.bodyMetric.findMany({
    where: { userId: auth.user.userId },
    orderBy: { recordedAt: "asc" },
    take: 90,
  });
  return ok({ metrics });
}

export async function POST(request: NextRequest) {
  try {
    const auth = await guard(request, "workout:log_session");
    if ("error" in auth) return auth.error;
    const roleNames = await resolveUserRoleNames(auth.user.userId);
    if (hasManagementRole(roleNames)) {
      return NextResponse.json({ error: "Coaches and admins cannot track personal body metrics in this account. Use a separate athlete account." }, { status: 403 });
    }
    const input = await parseJson(request, bodyMetricSchema);
    const recordedAt = input.recordedAt ? new Date(input.recordedAt) : new Date(new Date().toISOString().slice(0, 10));
    const data = {
        userId: auth.user.userId,
        recordedAt,
        weightKg: input.weightKg,
        bodyFatPct: input.bodyFatPct,
        leanMassKg: input.leanMassKg,
        waistCm: input.waistCm,
        notes: input.notes,
        source: input.source ?? "manual",
    };
    const metric = await prisma.bodyMetric.upsert({
      where: { userId_recordedAt: { userId: auth.user.userId, recordedAt } },
      create: data,
      update: data,
    });
    return ok({ metric }, 201);
  } catch (error) {
    return fail(error);
  }
}
