import { subDays } from "date-fns";
import { ok } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { route } from "@/lib/route";

export const GET = route("admin:view_all_users", async () => {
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
});
