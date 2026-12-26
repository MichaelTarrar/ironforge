import { ok, parseJson } from "@/lib/api";
import { assertBarcodeFree } from "@/lib/barcodes";
import { canManageFoods } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { foodSchema } from "@/lib/validators";

export const PATCH = route<{ foodId: string }>("content:submit_food", async ({ request, me, params: { foodId } }) => {
  const existing = await prisma.foodItem.findUnique({ where: { foodId } });
  if (!existing) return problem("Food not found", 404);
  if (existing.createdBy !== me.userId && !canManageFoods(me)) return problem("You can edit only foods you created", 403);
  const input = await parseJson(request, foodSchema.partial());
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
});

export const DELETE = route<{ foodId: string }>("content:submit_food", async ({ me, params: { foodId } }) => {
  const existing = await prisma.foodItem.findUnique({ where: { foodId } });
  if (!existing) return problem("Food not found", 404);
  if (existing.createdBy !== me.userId && !canManageFoods(me)) return problem("You can delete only foods you created", 403);
  if (existing.isPublic && !canManageFoods(me)) return problem("Global foods can be deleted only by admins or moderators", 403);
  const logCount = await prisma.dailyNutritionLog.count({ where: { foodId } });
  if (logCount > 0) {
    await prisma.foodItem.update({
      where: { foodId },
      data: { name: `${existing.name} (deleted)`, createdBy: null, isPublic: false, isVerified: false, dataSource: "deleted_user_custom" },
    });
    return ok({ deleted: true, foodId, retainedForHistory: true });
  }
  await prisma.foodItem.delete({ where: { foodId } });
  return ok({ deleted: true, foodId });
});
