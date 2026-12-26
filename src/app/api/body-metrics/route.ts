import { ok, parseJson } from "@/lib/api";
import { hasManagementRole } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { bodyMetricSchema } from "@/lib/validators";

export const GET = route(null, async ({ me }) => {
  if (hasManagementRole(me.roles)) {
    return problem("Coaches and admins cannot track personal body metrics in this account. Use a separate athlete account.", 403);
  }
  const metrics = await prisma.bodyMetric.findMany({
    where: { userId: me.userId },
    orderBy: { recordedAt: "asc" },
    take: 90,
  });
  return ok({ metrics });
});

export const POST = route("workout:log_session", async ({ request, me }) => {
  if (hasManagementRole(me.roles)) {
    return problem("Coaches and admins cannot track personal body metrics in this account. Use a separate athlete account.", 403);
  }
  const input = await parseJson(request, bodyMetricSchema);
  const recordedAt = input.recordedAt ? new Date(input.recordedAt) : new Date(new Date().toISOString().slice(0, 10));
  const data = {
      userId: me.userId,
      recordedAt,
      weightKg: input.weightKg,
      bodyFatPct: input.bodyFatPct,
      leanMassKg: input.leanMassKg,
      waistCm: input.waistCm,
      notes: input.notes,
      source: input.source ?? "manual",
  };
  const metric = await prisma.bodyMetric.upsert({
    where: { userId_recordedAt: { userId: me.userId, recordedAt } },
    create: data,
    update: data,
  });
  return ok({ metric }, 201);
});
