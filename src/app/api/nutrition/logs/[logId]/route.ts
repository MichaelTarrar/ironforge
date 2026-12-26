import { ok, parseJson } from "@/lib/api";
import { calculateLoggedMacros } from "@/lib/nutrition";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { nutritionLogUpdateSchema } from "@/lib/validators";

export const PATCH = route<{ logId: string }>("nutrition:log_food", async ({ request, me, params: { logId } }) => {
  const existing = await prisma.dailyNutritionLog.findFirst({ where: { logId, userId: me.userId } });
  if (!existing) return problem("Nutrition log not found", 404);
  const input = await parseJson(request, nutritionLogUpdateSchema);
  const foodId = input.foodId ?? existing.foodId;
  const quantityG = input.quantityG ?? existing.quantityG;
  const mealSlot = input.mealSlot ?? existing.mealSlot;
  const logDate = input.logDate ? new Date(input.logDate) : existing.logDate;
  if (!mealSlot) return problem("Meal slot is required", 422);
  if (!logDate) return problem("Meal date is required", 422);
  const food = await prisma.foodItem.findFirst({
    where: { foodId, OR: [{ isPublic: true }, { createdBy: me.userId }] },
  });
  if (!food) return problem("Food not found", 404);
  const calculated = calculateLoggedMacros(food, quantityG);
  const macros = {
    caloriesLogged: input.caloriesLogged ?? calculated.caloriesLogged,
    proteinLogged: input.proteinLogged ?? calculated.proteinLogged,
    carbsLogged: input.carbsLogged ?? calculated.carbsLogged,
    fatLogged: input.fatLogged ?? calculated.fatLogged,
  };
  const log = await prisma.dailyNutritionLog.update({
    where: { logId },
    data: {
      logDate,
      mealSlot,
      foodId,
      quantityG,
      mealTime: input.mealTime,
      notes: input.notes,
      ...macros,
    },
    include: { food: true },
  });
  return ok({ log });
});

export const DELETE = route<{ logId: string }>("nutrition:log_food", async ({ me, params: { logId } }) => {
  const existing = await prisma.dailyNutritionLog.findFirst({ where: { logId, userId: me.userId } });
  if (!existing) return problem("Nutrition log not found", 404);
  await prisma.dailyNutritionLog.delete({ where: { logId } });
  return ok({ deleted: true, logId });
});
