import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { calculateLoggedMacros } from "@/lib/nutrition";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { nutritionLogSchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "nutrition:view_history");
  if ("error" in auth) return auth.error;
  const date = request.nextUrl.searchParams.get("date") ?? new Date().toISOString().slice(0, 10);
  const logs = await prisma.dailyNutritionLog.findMany({
    where: { userId: auth.user.userId, logDate: new Date(date) },
    include: { food: true },
    orderBy: { loggedAt: "desc" },
  });
  return ok({ logs });
}

export async function POST(request: NextRequest) {
  try {
    const auth = await guard(request, "nutrition:log_food");
    if ("error" in auth) return auth.error;
    const input = await parseJson(request, nutritionLogSchema);
    const food = await prisma.foodItem.findUnique({ where: { foodId: input.foodId } });
    if (!food) return NextResponse.json({ error: "Food not found" }, { status: 404 });
    const calculated = calculateLoggedMacros(food, input.quantityG);
    const macros = {
      caloriesLogged: input.caloriesLogged ?? calculated.caloriesLogged,
      proteinLogged: input.proteinLogged ?? calculated.proteinLogged,
      carbsLogged: input.carbsLogged ?? calculated.carbsLogged,
      fatLogged: input.fatLogged ?? calculated.fatLogged,
    };
    const log = await prisma.dailyNutritionLog.create({
      data: {
        userId: auth.user.userId,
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
  } catch (error) {
    return fail(error);
  }
}
