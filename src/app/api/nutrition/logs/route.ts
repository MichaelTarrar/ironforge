import { ok, parseJson } from "@/lib/api";
import { calculateLoggedMacros } from "@/lib/nutrition";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { nutritionLogSchema } from "@/lib/validators";

export const GET = route("nutrition:view_history", async ({ request, me }) => {
  const date = request.nextUrl.searchParams.get("date") ?? new Date().toISOString().slice(0, 10);
  const logs = await prisma.dailyNutritionLog.findMany({
    where: { userId: me.userId, logDate: new Date(date) },
    include: { food: true },
    orderBy: { loggedAt: "desc" },
  });
  return ok({ logs });
});

export const POST = route("nutrition:log_food", async ({ request, me }) => {
  const input = await parseJson(request, nutritionLogSchema);
  const food = await prisma.foodItem.findUnique({ where: { foodId: input.foodId } });
  if (!food) return problem("Food not found", 404);
  const calculated = calculateLoggedMacros(food, input.quantityG);
  const macros = {
    caloriesLogged: input.caloriesLogged ?? calculated.caloriesLogged,
    proteinLogged: input.proteinLogged ?? calculated.proteinLogged,
    carbsLogged: input.carbsLogged ?? calculated.carbsLogged,
    fatLogged: input.fatLogged ?? calculated.fatLogged,
  };
  const log = await prisma.dailyNutritionLog.create({
    data: {
      userId: me.userId,
      logDate: new Date(input.logDate),
      mealSlot: input.mealSlot,
      foodId: input.foodId,
      quantityG: input.quantityG,
      mealTime: input.mealTime,
      notes: input.notes,
      ...macros,
    },
    include: { food: true },
  });
  return ok({ log }, 201);
});
