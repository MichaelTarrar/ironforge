import { ok } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { route } from "@/lib/route";

export const GET = route("nutrition:view_history", async ({ request, me }) => {
  const date = request.nextUrl.searchParams.get("date") ?? new Date().toISOString().slice(0, 10);
  const logDate = new Date(date);
  const [summary, target, logs] = await Promise.all([
    prisma.dailyNutritionLog.aggregate({
      where: { userId: me.userId, logDate },
      _sum: { caloriesLogged: true, proteinLogged: true, carbsLogged: true, fatLogged: true },
    }),
    prisma.nutritionTarget.findFirst({
      where: { userId: me.userId, effectiveDate: { lte: logDate } },
      orderBy: { effectiveDate: "desc" },
    }),
    prisma.dailyNutritionLog.findMany({
      where: { userId: me.userId, logDate },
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
});
