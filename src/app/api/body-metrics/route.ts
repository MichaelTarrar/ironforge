import type { NextRequest } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { bodyMetricSchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "workout:view_analytics");
  if ("error" in auth) return auth.error;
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
    const input = await parseJson(request, bodyMetricSchema);
    const metric = await prisma.bodyMetric.create({
      data: {
        userId: auth.user.userId,
        recordedAt: input.recordedAt ? new Date(input.recordedAt) : new Date(),
        weightKg: input.weightKg,
        bodyFatPct: input.bodyFatPct,
        leanMassKg: input.leanMassKg,
        waistCm: input.waistCm,
        notes: input.notes,
        source: input.source ?? "manual",
      },
    });
    return ok({ metric }, 201);
  } catch (error) {
    return fail(error);
  }
}
