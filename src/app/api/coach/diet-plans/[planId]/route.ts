import { NextResponse } from "next/server";
import { z } from "zod";
import { ok } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { coachDietPlanSchema } from "@/lib/validators";

const includePlan = {
  client: { select: { userId: true, displayName: true, username: true, email: true, subscriptionStatus: true } },
  completions: { orderBy: { logDate: "desc" as const }, take: 30 },
};

async function findPlan(coachUserId: string, planId: string) {
  return prisma.coachDietPlan.findFirst({ where: { coachUserId, planId }, include: includePlan });
}

export const GET = route<{ planId: string }>("coach:assign_programs", async ({ me, params: { planId } }) => {
  const plan = await findPlan(me.userId, planId);
  if (!plan) return problem("Diet plan not found", 404);
  const logs = await prisma.dailyNutritionLog.findMany({
    where: { userId: plan.clientUserId, logDate: { gte: plan.startDate, lte: plan.endDate } },
    include: { food: true },
    orderBy: { loggedAt: "desc" },
    take: 50,
  });
  return ok({ plan, logs });
});

export const PATCH = route<{ planId: string }>("coach:assign_programs", async ({ request, me, params: { planId } }) => {
  const existing = await findPlan(me.userId, planId);
  if (!existing) return problem("Diet plan not found", 404);
  const input = coachDietPlanSchema.partial().extend({ status: z.enum(["active", "completed", "archived", "cancelled"]).optional() }).safeParse(await request.json().catch(() => ({})));
  if (!input.success) return NextResponse.json({ error: "Validation failed", issues: input.error.issues }, { status: 422 });
  const data = input.data as any;
  const plan = await prisma.coachDietPlan.update({
    where: { planId },
    data: {
      clientUserId: data.clientUserId,
      title: data.title,
      startDate: data.startDate ? new Date(data.startDate) : undefined,
      endDate: data.endDate ? new Date(data.endDate) : undefined,
      caloriesTarget: data.caloriesTarget,
      proteinGTarget: data.proteinGTarget,
      carbsGTarget: data.carbsGTarget,
      fatGTarget: data.fatGTarget,
      completionThresholdPct: data.completionThresholdPct,
      notes: data.notes,
      durationLabel: data.durationLabel,
      status: data.status,
    },
    include: includePlan,
  });
  return ok({ plan });
});

export const DELETE = route<{ planId: string }>("coach:assign_programs", async ({ me, params: { planId } }) => {
  const existing = await findPlan(me.userId, planId);
  if (!existing) return problem("Diet plan not found", 404);
  const plan = await prisma.coachDietPlan.update({ where: { planId }, data: { status: "archived" }, include: includePlan });
  return ok({ plan, archived: true });
});
