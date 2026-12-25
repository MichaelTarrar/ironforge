import type { NextRequest } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { assertBarcodeFree } from "@/lib/barcodes";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { foodSchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "admin:view_all_users");
  if ("error" in auth) return auth.error;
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
}

export async function POST(request: NextRequest) {
  try {
    const auth = await guard(request, "admin:manage_food_db");
    if ("error" in auth) return auth.error;
    const input = await parseJson(request, foodSchema);
    await assertBarcodeFree(input.barcode);
    const food = await prisma.foodItem.create({
      data: {
        ...input,
        barcode: input.barcode || null,
        brand: input.brand || null,
        createdBy: auth.user.userId,
        dataSource: input.dataSource ?? "admin",
        isVerified: input.isVerified ?? true,
        isPublic: input.isPublic ?? true,
      },
    });
    return ok({ food }, 201);
  } catch (error) {
    return fail(error);
  }
}
