import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, ok } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { coachDietPlanSchema } from "@/lib/validators";

const includePlan = {
  client: { select: { userId: true, displayName: true, username: true, email: true, subscriptionStatus: true } },
  completions: { orderBy: { logDate: "desc" as const }, take: 30 },
};

async function findPlan(coachUserId: string, planId: string) {
  return prisma.coachDietPlan.findFirst({ where: { coachUserId, planId }, include: includePlan });
}

export async function GET(request: NextRequest, context: { params: Promise<{ planId: string }> }) {
  const auth = await guard(request, "coach:assign_programs");
  if ("error" in auth) return auth.error;
  const { planId } = await context.params;
  const plan = await findPlan(auth.user.userId, planId);
  if (!plan) return NextResponse.json({ error: "Diet plan not found" }, { status: 404 });
  const logs = await prisma.dailyNutritionLog.findMany({
    where: { userId: plan.clientUserId, logDate: { gte: plan.startDate, lte: plan.endDate } },
    include: { food: true },
    orderBy: { loggedAt: "desc" },
    take: 50,
  });
  return ok({ plan, logs });
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ planId: string }> }) {
  try {
    const auth = await guard(request, "coach:assign_programs");
    if ("error" in auth) return auth.error;
    const { planId } = await context.params;
    const existing = await findPlan(auth.user.userId, planId);
    if (!existing) return NextResponse.json({ error: "Diet plan not found" }, { status: 404 });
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
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ planId: string }> }) {
  try {
    const auth = await guard(request, "coach:assign_programs");
    if ("error" in auth) return auth.error;
    const { planId } = await context.params;
    const existing = await findPlan(auth.user.userId, planId);
    if (!existing) return NextResponse.json({ error: "Diet plan not found" }, { status: 404 });
    const plan = await prisma.coachDietPlan.update({ where: { planId }, data: { status: "archived" }, include: includePlan });
    return ok({ plan, archived: true });
  } catch (error) {
    return fail(error);
  }
}
