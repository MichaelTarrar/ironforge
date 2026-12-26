import { ok, parseJson } from "@/lib/api";
import { assertBarcodeFree } from "@/lib/barcodes";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { foodSchema } from "@/lib/validators";

export const GET = route<{ foodId: string }>("admin:view_all_users", async ({ params: { foodId } }) => {
  const food = await prisma.foodItem.findUnique({ where: { foodId }, include: { creator: { select: { displayName: true, email: true } } } });
  if (!food) return problem("Food not found", 404);
  return ok({ food });
});

export const PATCH = route<{ foodId: string }>("admin:manage_food_db", async ({ request, params: { foodId } }) => {
  const input = await parseJson(request, foodSchema.partial());
  await assertBarcodeFree(input.barcode, foodId);
  const food = await prisma.foodItem.update({
    where: { foodId },
    data: { ...input, barcode: input.barcode === "" ? null : input.barcode, brand: input.brand === "" ? null : input.brand },
  });
  return ok({ food });
});

export const DELETE = route<{ foodId: string }>("admin:manage_food_db", async ({ params: { foodId } }) => {
  await prisma.foodItem.delete({ where: { foodId } });
  return ok({ deleted: true, foodId });
});
