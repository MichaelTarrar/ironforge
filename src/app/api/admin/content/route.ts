import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok } from "@/lib/api";
import { assertBarcodeFree } from "@/lib/barcodes";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { adminContentSchema, exerciseSchema, foodSchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "admin:view_all_users");
  if ("error" in auth) return auth.error;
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
}

export async function POST(request: NextRequest) {
  try {
    const auth = await guard(request, "admin:manage_food_db");
    if ("error" in auth) return auth.error;
    const body = await request.json().catch(() => ({}));
    const resource = body.resource;
    if (resource === "food") {
      const input = foodSchema.parse(body.food ?? body);
      await assertBarcodeFree(input.barcode);
      const food = await prisma.foodItem.create({
        data: { ...input, createdBy: auth.user.userId, dataSource: "admin", isVerified: true },
      });
      return ok({ food }, 201);
    }
    if (resource === "exercise") {
      const input = exerciseSchema.parse(body.exercise ?? body);
      const exercise = await prisma.exercise.create({
        data: { ...input, demoVideoUrl: input.demoVideoUrl || null, createdBy: auth.user.userId },
      });
      return ok({ exercise }, 201);
    }
    return NextResponse.json({ error: "Unknown content resource" }, { status: 422 });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await guard(request, "admin:manage_food_db");
    if ("error" in auth) return auth.error;
    const input = adminContentSchema.parse(await request.json().catch(() => ({})));
    if (!input.id) return NextResponse.json({ error: "Content id is required" }, { status: 422 });
    if (input.resource === "food") {
      if (!input.food) return NextResponse.json({ error: "Food payload is required" }, { status: 422 });
      await assertBarcodeFree(input.food.barcode, input.id);
      const food = await prisma.foodItem.update({ where: { foodId: input.id }, data: input.food });
      return ok({ food });
    }
    if (!input.exercise) return NextResponse.json({ error: "Exercise payload is required" }, { status: 422 });
    const exercise = await prisma.exercise.update({
      where: { exerciseId: input.id },
      data: { ...input.exercise, demoVideoUrl: input.exercise.demoVideoUrl || undefined },
    });
    return ok({ exercise });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await guard(request, "admin:manage_food_db");
    if ("error" in auth) return auth.error;
    const resource = request.nextUrl.searchParams.get("resource");
    const id = request.nextUrl.searchParams.get("id") ?? "";
    if (resource === "food") await prisma.foodItem.delete({ where: { foodId: id } });
    else if (resource === "exercise") await prisma.exercise.delete({ where: { exerciseId: id } });
    else return NextResponse.json({ error: "Unknown content resource" }, { status: 422 });
    return ok({ deleted: true, resource, id });
  } catch (error) {
    return fail(error);
  }
}
