import { subDays } from "date-fns";
import { ok } from "@/lib/api";
import { hasManagementRole } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";

export const GET = route(null, async ({ me }) => {
  const today = new Date(new Date().toISOString().slice(0, 10));
  if (hasManagementRole(me.roles)) {
    return problem("Use the role-specific dashboard for this account.", 403);
  }
  const [nutrition, target, mesocycle, bodyMetrics, records, adjustments, subscription] = await Promise.all([
    prisma.dailyNutritionLog.aggregate({
      where: { userId: me.userId, logDate: today },
      _sum: { caloriesLogged: true, proteinLogged: true, carbsLogged: true, fatLogged: true },
    }),
    prisma.nutritionTarget.findFirst({
      where: { userId: me.userId, effectiveDate: { lte: today } },
      orderBy: { effectiveDate: "desc" },
    }),
    prisma.userMesocycle.findFirst({
      where: { userId: me.userId, status: "active" },
      include: { template: true, volumes: true },
      orderBy: { startDate: "desc" },
    }),
    prisma.bodyMetric.findMany({
      where: { userId: me.userId, recordedAt: { gte: subDays(today, 45) } },
      orderBy: { recordedAt: "asc" },
    }),
    prisma.personalRecord.findMany({ where: { userId: me.userId }, include: { exercise: true }, orderBy: { achievedAt: "desc" }, take: 10 }),
    prisma.algorithmAdjustment.findMany({ where: { userId: me.userId }, distinct: ["exerciseId"], include: { exercise: true }, orderBy: { appliedAt: "desc" }, take: 8 }),
    prisma.userSubscription.findFirst({
      where: { userId: me.userId, status: "active" },
      include: { plan: true },
      orderBy: { startedAt: "desc" },
    }),
  ]);
  return ok({
    user: me,
    subscription,
    nutrition: {
      totals: {
        calories: nutrition._sum.caloriesLogged ?? 0,
        protein: nutrition._sum.proteinLogged ?? 0,
        carbs: nutrition._sum.carbsLogged ?? 0,
        fat: nutrition._sum.fatLogged ?? 0,
      },
      target,
    },
    mesocycle,
    bodyMetrics,
    records,
    adjustments,
  });
});
