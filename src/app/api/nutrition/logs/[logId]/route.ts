import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok } from "@/lib/api";
import { calculateLoggedMacros } from "@/lib/nutrition";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { nutritionLogUpdateSchema } from "@/lib/validators";

export async function PATCH(request: NextRequest, context: { params: Promise<{ logId: string }> }) {
  try {
    const auth = await guard(request, "nutrition:log_food");
    if ("error" in auth) return auth.error;
    const { logId } = await context.params;
    const existing = await prisma.dailyNutritionLog.findFirst({ where: { logId, userId: auth.user.userId } });
    if (!existing) return NextResponse.json({ error: "Nutrition log not found" }, { status: 404 });
    const input = nutritionLogUpdateSchema.parse(await request.json().catch(() => ({})));
    const foodId = input.foodId ?? existing.foodId;
    const quantityG = input.quantityG ?? existing.quantityG;
    const mealSlot = input.mealSlot ?? existing.mealSlot;
    const logDate = input.logDate ? new Date(input.logDate) : existing.logDate;
    if (!mealSlot) return NextResponse.json({ error: "Meal slot is required" }, { status: 422 });
    if (!logDate) return NextResponse.json({ error: "Meal date is required" }, { status: 422 });
    const food = await prisma.foodItem.findFirst({
      where: { foodId, OR: [{ isPublic: true }, { createdBy: auth.user.userId }] },
    });
    if (!food) return NextResponse.json({ error: "Food not found" }, { status: 404 });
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
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ logId: string }> }) {
  try {
    const auth = await guard(request, "nutrition:log_food");
    if ("error" in auth) return auth.error;
    const { logId } = await context.params;
    const existing = await prisma.dailyNutritionLog.findFirst({ where: { logId, userId: auth.user.userId } });
    if (!existing) return NextResponse.json({ error: "Nutrition log not found" }, { status: 404 });
    await prisma.dailyNutritionLog.delete({ where: { logId } });
    return ok({ deleted: true, logId });
  } catch (error) {
    return fail(error);
  }
}
