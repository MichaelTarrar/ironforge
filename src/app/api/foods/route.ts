import { ok, parseJson } from "@/lib/api";
import { assertBarcodeFree } from "@/lib/barcodes";
import { canManageFoods } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { route } from "@/lib/route";
import { foodSchema } from "@/lib/validators";

function cleanFoodInput<T extends { barcode?: string | null; brand?: string | null }>(input: T) {
  return {
    ...input,
    barcode: input.barcode?.trim() ? input.barcode.trim() : undefined,
    brand: input.brand?.trim() ? input.brand.trim() : undefined,
  };
}

export const GET = route("nutrition:log_food", async ({ request, me }) => {
  const query = request.nextUrl.searchParams.get("query") ?? "";
  const foods = await prisma.foodItem.findMany({
    where: {
      OR: [{ isPublic: true }, { createdBy: me.userId }],
      ...(query
        ? {
            AND: [{
              OR: [
              { name: { contains: query, mode: "insensitive" } },
              { brand: { contains: query, mode: "insensitive" } },
              { barcode: { equals: query } },
              ],
            }],
          }
        : {}),
    },
    orderBy: [{ isVerified: "desc" }, { name: "asc" }],
    take: 25,
  });
  return ok({ foods });
});

export const POST = route("content:submit_food", async ({ request, me }) => {
  const input = await parseJson(request, foodSchema);
  const canManagePublic = canManageFoods(me);
  await assertBarcodeFree(input.barcode?.trim());
  const food = await prisma.foodItem.create({
    data: {
      ...cleanFoodInput(input),
      createdBy: me.userId,
      dataSource: canManagePublic ? "admin" : "user_custom",
      isVerified: canManagePublic,
      isPublic: canManagePublic,
    },
  });
  return ok({ food }, 201);
});
