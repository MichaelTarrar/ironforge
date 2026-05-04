import type { NextRequest } from "next/server";
import { subDays } from "date-fns";
import { ok } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "admin:view_all_users");
  if ("error" in auth) return auth.error;
  const since = subDays(new Date(), 30);
  const [newUsers, workouts, nutritionLogs, completedDietDays, pendingFoods, premiumTemplates] = await Promise.all([
    prisma.user.count({ where: { createdAt: { gte: since } } }),
    prisma.workoutSession.count({ where: { startedAt: { gte: since } } }),
    prisma.dailyNutritionLog.count({ where: { loggedAt: { gte: since } } }),
    prisma.dietPlanDayCompletion.count({ where: { markedComplete: true, completedAt: { gte: since } } }),
    prisma.foodItem.count({ where: { isVerified: false } }),
    prisma.mesocycleTemplate.count({ where: { isPremium: true } }),
  ]);
  return ok({ analytics: { newUsers, workouts, nutritionLogs, completedDietDays, pendingFoods, premiumTemplates } });
}
