import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { subDays } from "date-fns";
import { ok } from "@/lib/api";
import { authenticate, resolveUserPermissions } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await authenticate(request);
  if ("error" in auth) return auth.error;
  const today = new Date(new Date().toISOString().slice(0, 10));
  const roles = await prisma.userRole.findMany({ where: { userId: auth.user.userId }, include: { role: true } });
  const roleNames = roles.map((entry) => entry.role.roleName);
  if (roleNames.includes("admin") || roleNames.includes("coach")) {
    return NextResponse.json({ error: "Use the role-specific dashboard for this account." }, { status: 403 });
  }
  const [nutrition, target, mesocycle, bodyMetrics, sessions, records, adjustments, activeSubscription] = await Promise.all([
    prisma.dailyNutritionLog.aggregate({
      where: { userId: auth.user.userId, logDate: today },
      _sum: { caloriesLogged: true, proteinLogged: true, carbsLogged: true, fatLogged: true },
    }),
    prisma.nutritionTarget.findFirst({
      where: { userId: auth.user.userId, effectiveDate: { lte: today } },
      orderBy: { effectiveDate: "desc" },
    }),
    prisma.userMesocycle.findFirst({
      where: { userId: auth.user.userId, status: "active" },
      include: { template: true, volumes: true },
      orderBy: { startDate: "desc" },
    }),
    prisma.bodyMetric.findMany({
      where: { userId: auth.user.userId, recordedAt: { gte: subDays(today, 45) } },
      orderBy: { recordedAt: "asc" },
    }),
    prisma.workoutSession.findMany({
      where: { userId: auth.user.userId },
      include: { sets: { include: { exercise: true } } },
      orderBy: { startedAt: "desc" },
      take: 8,
    }),
    prisma.personalRecord.findMany({ where: { userId: auth.user.userId }, include: { exercise: true }, orderBy: { achievedAt: "desc" }, take: 10 }),
    prisma.algorithmAdjustment.findMany({ where: { userId: auth.user.userId }, include: { exercise: true }, orderBy: { appliedAt: "desc" }, take: 8 }),
    prisma.userSubscription.findFirst({
      where: { userId: auth.user.userId, status: "active" },
      include: { plan: true },
      orderBy: { startedAt: "desc" },
    }),
  ]);
  const permissions = [...(await resolveUserPermissions(auth.user.userId))];
  return ok({
    user: auth.user,
    permissions,
    roles: roleNames,
    subscription: activeSubscription,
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
    sessions,
    records,
    adjustments,
  });
}
