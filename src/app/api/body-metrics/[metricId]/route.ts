import { ok, parseJson } from "@/lib/api";
import { hasManagementRole } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { bodyMetricSchema } from "@/lib/validators";

export const PATCH = route<{ metricId: string }>("workout:log_session", async ({ request, me, params: { metricId } }) => {
  if (hasManagementRole(me.roles)) {
    return problem("Coaches and admins cannot track personal body metrics in this account. Use a separate athlete account.", 403);
  }
  const existing = await prisma.bodyMetric.findFirst({ where: { metricId, userId: me.userId } });
  if (!existing) return problem("Body metric not found", 404);
  const input = await parseJson(request, bodyMetricSchema.partial());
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
});

export const DELETE = route<{ metricId: string }>("workout:log_session", async ({ me, params: { metricId } }) => {
  if (hasManagementRole(me.roles)) {
    return problem("Coaches and admins cannot track personal body metrics in this account. Use a separate athlete account.", 403);
  }
  const existing = await prisma.bodyMetric.findFirst({ where: { metricId, userId: me.userId } });
  if (!existing) return problem("Body metric not found", 404);
  await prisma.bodyMetric.delete({ where: { metricId } });
  return ok({ deleted: true, metricId });
});
