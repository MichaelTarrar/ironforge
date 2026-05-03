import type { NextRequest } from "next/server";
import { ok } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "nutrition:view_history");
  if ("error" in auth) return auth.error;
  const date = request.nextUrl.searchParams.get("date") ?? new Date().toISOString().slice(0, 10);
  const logDate = new Date(date);
  const [summary, target, logs] = await Promise.all([
    prisma.dailyNutritionLog.aggregate({
      where: { userId: auth.user.userId, logDate },
      _sum: { caloriesLogged: true, proteinLogged: true, carbsLogged: true, fatLogged: true },
    }),
    prisma.nutritionTarget.findFirst({
      where: { userId: auth.user.userId, effectiveDate: { lte: logDate } },
      orderBy: { effectiveDate: "desc" },
    }),
    prisma.dailyNutritionLog.findMany({
      where: { userId: auth.user.userId, logDate },
      include: { food: true },
      orderBy: { loggedAt: "desc" },
    }),
  ]);
  return ok({
    date,
    totals: {
      calories: summary._sum.caloriesLogged ?? 0,
      protein: summary._sum.proteinLogged ?? 0,
      carbs: summary._sum.carbsLogged ?? 0,
      fat: summary._sum.fatLogged ?? 0,
    },
    target,
    logs,
  });
}
