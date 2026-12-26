import { ok } from "@/lib/api";
import { planThresholdMet } from "@/lib/nutrition";
import { prisma } from "@/lib/prisma";
import { route } from "@/lib/route";

export const GET = route("nutrition:view_history", async ({ request, me }) => {
  const date = request.nextUrl.searchParams.get("date") ?? new Date().toISOString().slice(0, 10);
  const logDate = new Date(date);
  const [plan, summary, logs] = await Promise.all([
    prisma.coachDietPlan.findFirst({
      where: {
        clientUserId: me.userId,
        status: "active",
        startDate: { lte: logDate },
        endDate: { gte: logDate },
      },
      include: { coach: { select: { userId: true, displayName: true, email: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.dailyNutritionLog.aggregate({
      where: { userId: me.userId, logDate },
      _sum: { caloriesLogged: true, proteinLogged: true, carbsLogged: true, fatLogged: true },
    }),
    prisma.dailyNutritionLog.findMany({
      where: { userId: me.userId, logDate },
      include: { food: true },
      orderBy: { loggedAt: "desc" },
    }),
  ]);
  if (!plan) return ok({ plan: null, date, logs, totals: { calories: 0, protein: 0, carbs: 0, fat: 0 }, canComplete: false });
  const totals = {
    calories: summary._sum.caloriesLogged ?? 0,
    protein: summary._sum.proteinLogged ?? 0,
    carbs: summary._sum.carbsLogged ?? 0,
    fat: summary._sum.fatLogged ?? 0,
  };
  const thresholdMet = planThresholdMet({
    caloriesLogged: totals.calories,
    proteinLogged: totals.protein,
    caloriesTarget: plan.caloriesTarget,
    proteinGTarget: plan.proteinGTarget,
    thresholdPct: plan.completionThresholdPct,
  });
  const completion = await prisma.dietPlanDayCompletion.findUnique({
    where: { planId_clientUserId_logDate: { planId: plan.planId, clientUserId: me.userId, logDate } },
  });
  return ok({ plan, date, logs, totals, thresholdMet, canComplete: thresholdMet, completion });
});
