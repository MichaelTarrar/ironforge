import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok } from "@/lib/api";
import { assertBarcodeFree } from "@/lib/barcodes";
import { guard, resolveUserPermissions } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { foodSchema } from "@/lib/validators";

async function canManageFood(userId: string, foodId: string) {
  const [food, permissions] = await Promise.all([
    prisma.foodItem.findUnique({ where: { foodId } }),
    resolveUserPermissions(userId),
  ]);
  if (!food) return { food: null, allowed: false, admin: false };
  const admin = permissions.has("admin:manage_food_db") || permissions.has("mod:approve_food");
  return { food, allowed: admin || food.createdBy === userId, admin };
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ foodId: string }> }) {
  try {
    const auth = await guard(request, "content:submit_food");
    if ("error" in auth) return auth.error;
    const { foodId } = await context.params;
    const access = await canManageFood(auth.user.userId, foodId);
    if (!access.food) return NextResponse.json({ error: "Food not found" }, { status: 404 });
    if (!access.allowed) return NextResponse.json({ error: "You can edit only foods you created" }, { status: 403 });
    const input = foodSchema.partial().parse(await request.json().catch(() => ({})));
    await assertBarcodeFree(input.barcode?.trim(), foodId);
    const food = await prisma.foodItem.update({
      where: { foodId },
      data: {
        ...input,
        barcode: input.barcode?.trim() ? input.barcode.trim() : undefined,
        brand: input.brand?.trim() ? input.brand.trim() : undefined,
      },
    });
    return ok({ food });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ foodId: string }> }) {
  try {
    const auth = await guard(request, "content:submit_food");
    if ("error" in auth) return auth.error;
    const { foodId } = await context.params;
    const access = await canManageFood(auth.user.userId, foodId);
    if (!access.food) return NextResponse.json({ error: "Food not found" }, { status: 404 });
    if (!access.allowed) return NextResponse.json({ error: "You can delete only foods you created" }, { status: 403 });
    if (access.food.isPublic && !access.admin) return NextResponse.json({ error: "Global foods can be deleted only by admins or moderators" }, { status: 403 });
    const logCount = await prisma.dailyNutritionLog.count({ where: { foodId } });
    if (logCount > 0) {
      await prisma.foodItem.update({
        where: { foodId },
        data: { name: `${access.food.name} (deleted)`, createdBy: null, isPublic: false, isVerified: false, dataSource: "deleted_user_custom" },
      });
      return ok({ deleted: true, foodId, retainedForHistory: true });
    }
    await prisma.foodItem.delete({ where: { foodId } });
    return ok({ deleted: true, foodId });
  } catch (error) {
    return fail(error);
  }
}
