import { ok, parseJson } from "@/lib/api";
import { assertBarcodeFree } from "@/lib/barcodes";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { adminContentSchema, exerciseSchema, foodSchema } from "@/lib/validators";

export const GET = route("admin:view_all_users", async ({ request }) => {
  const query = request.nextUrl.searchParams.get("query")?.trim() ?? "";
  const [foods, exercises] = await Promise.all([
    prisma.foodItem.findMany({
      where: query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { brand: { contains: query, mode: "insensitive" } },
            ],
          }
        : {},
      orderBy: [{ isVerified: "asc" }, { name: "asc" }],
      take: 25,
    }),
    prisma.exercise.findMany({
      where: query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { primaryMuscle: { contains: query, mode: "insensitive" } },
              { equipment: { contains: query, mode: "insensitive" } },
            ],
          }
        : {},
      orderBy: { name: "asc" },
      take: 25,
    }),
  ]);
  return ok({ foods, exercises });
});

export const POST = route("admin:manage_food_db", async ({ request, me }) => {
  const body = await request.json().catch(() => ({}));
  const resource = body.resource;
  if (resource === "food") {
    const input = foodSchema.parse(body.food ?? body);
    await assertBarcodeFree(input.barcode);
    const food = await prisma.foodItem.create({
      data: { ...input, createdBy: me.userId, dataSource: "admin", isVerified: true },
    });
    return ok({ food }, 201);
  }
  if (resource === "exercise") {
    const input = exerciseSchema.parse(body.exercise ?? body);
    const exercise = await prisma.exercise.create({
      data: { ...input, demoVideoUrl: input.demoVideoUrl || null, createdBy: me.userId },
    });
    return ok({ exercise }, 201);
  }
  return problem("Unknown content resource", 422);
});

export const PATCH = route("admin:manage_food_db", async ({ request }) => {
  const input = await parseJson(request, adminContentSchema);
  if (!input.id) return problem("Content id is required", 422);
  if (input.resource === "food") {
    if (!input.food) return problem("Food payload is required", 422);
    await assertBarcodeFree(input.food.barcode, input.id);
    const food = await prisma.foodItem.update({ where: { foodId: input.id }, data: input.food });
    return ok({ food });
  }
  if (!input.exercise) return problem("Exercise payload is required", 422);
  const exercise = await prisma.exercise.update({
    where: { exerciseId: input.id },
    data: { ...input.exercise, demoVideoUrl: input.exercise.demoVideoUrl || undefined },
  });
  return ok({ exercise });
});

export const DELETE = route("admin:manage_food_db", async ({ request }) => {
  const resource = request.nextUrl.searchParams.get("resource");
  const id = request.nextUrl.searchParams.get("id") ?? "";
  if (resource === "food") await prisma.foodItem.delete({ where: { foodId: id } });
  else if (resource === "exercise") await prisma.exercise.delete({ where: { exerciseId: id } });
  else return problem("Unknown content resource", 422);
  return ok({ deleted: true, resource, id });
});
