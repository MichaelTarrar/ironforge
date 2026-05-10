import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok } from "@/lib/api";
import { guard, hasManagementRole, resolveUserRoleNames } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { bodyMetricSchema } from "@/lib/validators";

export async function PATCH(request: NextRequest, context: { params: Promise<{ metricId: string }> }) {
  try {
    const auth = await guard(request, "workout:log_session");
    if ("error" in auth) return auth.error;
    const roleNames = await resolveUserRoleNames(auth.user.userId);
    if (hasManagementRole(roleNames)) {
      return NextResponse.json({ error: "Coaches and admins cannot track personal body metrics in this account. Use a separate athlete account." }, { status: 403 });
    }
    const { metricId } = await context.params;
    const existing = await prisma.bodyMetric.findFirst({ where: { metricId, userId: auth.user.userId } });
    if (!existing) return NextResponse.json({ error: "Body metric not found" }, { status: 404 });
    const input = bodyMetricSchema.partial().parse(await request.json().catch(() => ({})));
    const metric = await prisma.bodyMetric.update({
      where: { metricId },
      data: {
        recordedAt: input.recordedAt ? new Date(input.recordedAt) : undefined,
        weightKg: input.weightKg,
        bodyFatPct: input.bodyFatPct,
        leanMassKg: input.leanMassKg,
        waistCm: input.waistCm,
        notes: input.notes,
        source: input.source,
      },
    });
    return ok({ metric });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ metricId: string }> }) {
  try {
    const auth = await guard(request, "workout:log_session");
    if ("error" in auth) return auth.error;
    const roleNames = await resolveUserRoleNames(auth.user.userId);
    if (hasManagementRole(roleNames)) {
      return NextResponse.json({ error: "Coaches and admins cannot track personal body metrics in this account. Use a separate athlete account." }, { status: 403 });
    }
    const { metricId } = await context.params;
    const existing = await prisma.bodyMetric.findFirst({ where: { metricId, userId: auth.user.userId } });
    if (!existing) return NextResponse.json({ error: "Body metric not found" }, { status: 404 });
    await prisma.bodyMetric.delete({ where: { metricId } });
    return ok({ deleted: true, metricId });
  } catch (error) {
    return fail(error);
  }
}
