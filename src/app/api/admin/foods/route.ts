import { ok, parseJson } from "@/lib/api";
import { assertBarcodeFree } from "@/lib/barcodes";
import { prisma } from "@/lib/prisma";
import { route } from "@/lib/route";
import { foodSchema } from "@/lib/validators";

export const GET = route("admin:view_all_users", async ({ request }) => {
  const query = request.nextUrl.searchParams.get("query")?.trim() ?? "";
  const foods = await prisma.foodItem.findMany({
    where: query
      ? { OR: [{ name: { contains: query, mode: "insensitive" } }, { brand: { contains: query, mode: "insensitive" } }] }
      : {},
    include: { creator: { select: { displayName: true, email: true } } },
    orderBy: [{ isVerified: "asc" }, { name: "asc" }],
    take: 100,
  });
  return ok({ foods });
});

export const POST = route("admin:manage_food_db", async ({ request, me }) => {
  const input = await parseJson(request, foodSchema);
  await assertBarcodeFree(input.barcode);
  const food = await prisma.foodItem.create({
    data: {
      ...input,
      barcode: input.barcode || null,
      brand: input.brand || null,
      createdBy: me.userId,
      dataSource: input.dataSource ?? "admin",
      isVerified: input.isVerified ?? true,
      isPublic: input.isPublic ?? true,
    },
  });
  return ok({ food }, 201);
});
