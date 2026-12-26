import { NextResponse } from "next/server";
import { ok } from "@/lib/api";
import { planThresholdMet } from "@/lib/nutrition";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";

export const POST = route("nutrition:log_food", async ({ request, me }) => {
  const body = await request.json().catch(() => ({}));
  const date = String(body.date ?? new Date().toISOString().slice(0, 10));
  const logDate = new Date(date);
  const plan = await prisma.coachDietPlan.findFirst({
    where: {
      clientUserId: me.userId,
      status: "active",
      startDate: { lte: logDate },
      endDate: { gte: logDate },
    },
    orderBy: { createdAt: "desc" },
  });
  if (!plan) return problem("No assigned diet plan is active for this date", 404);
  const summary = await prisma.dailyNutritionLog.aggregate({
    where: { userId: me.userId, logDate },
    _sum: { caloriesLogged: true, proteinLogged: true, carbsLogged: true, fatLogged: true },
  });
  const totals = {
    caloriesLogged: summary._sum.caloriesLogged ?? 0,
    proteinLogged: summary._sum.proteinLogged ?? 0,
    carbsLogged: summary._sum.carbsLogged ?? 0,
    fatLogged: summary._sum.fatLogged ?? 0,
  };
  const thresholdMet = planThresholdMet({
    caloriesLogged: totals.caloriesLogged,
    proteinLogged: totals.proteinLogged,
    caloriesTarget: plan.caloriesTarget,
    proteinGTarget: plan.proteinGTarget,
    thresholdPct: plan.completionThresholdPct,
  });
  if (!thresholdMet) {
    const requiredCalories = Math.round(plan.caloriesTarget * (plan.completionThresholdPct / 100));
    return NextResponse.json({
      error: `You have logged ${Math.round(totals.caloriesLogged)} calories out of ${requiredCalories} required. Add more food before completing.`,
      totals,
    }, { status: 422 });
  }
  const completion = await prisma.dietPlanDayCompletion.upsert({
    where: { planId_clientUserId_logDate: { planId: plan.planId, clientUserId: me.userId, logDate } },
    create: {
      planId: plan.planId,
      clientUserId: me.userId,
      logDate,
      ...totals,
      thresholdMet,
      markedComplete: true,
      completedAt: new Date(),
    },
    update: {
      ...totals,
      thresholdMet,
      markedComplete: true,
      completedAt: new Date(),
    },
  });
  return ok({ completion, totals });
});
