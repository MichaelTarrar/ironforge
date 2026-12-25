import type { NextRequest } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { assertBarcodeFree } from "@/lib/barcodes";
import { guard, resolveUserPermissions } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { foodSchema } from "@/lib/validators";

function cleanFoodInput<T extends { barcode?: string | null; brand?: string | null }>(input: T) {
  return {
    ...input,
    barcode: input.barcode?.trim() ? input.barcode.trim() : undefined,
    brand: input.brand?.trim() ? input.brand.trim() : undefined,
  };
}

export async function GET(request: NextRequest) {
  const auth = await guard(request, "nutrition:log_food");
  if ("error" in auth) return auth.error;
  const query = request.nextUrl.searchParams.get("query") ?? "";
  const foods = await prisma.foodItem.findMany({
    where: {
      OR: [{ isPublic: true }, { createdBy: auth.user.userId }],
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
}

export async function POST(request: NextRequest) {
  try {
    const auth = await guard(request, "content:submit_food");
    if ("error" in auth) return auth.error;
    const input = await parseJson(request, foodSchema);
    const permissions = await resolveUserPermissions(auth.user.userId);
    const canManagePublic = permissions.has("admin:manage_food_db") || permissions.has("mod:approve_food");
    await assertBarcodeFree(input.barcode?.trim());
    const food = await prisma.foodItem.create({
      data: {
        ...cleanFoodInput(input),
        createdBy: auth.user.userId,
        dataSource: canManagePublic ? "admin" : "user_custom",
        isVerified: canManagePublic,
        isPublic: canManagePublic ? true : false,
      },
    });
    return ok({ food }, 201);
  } catch (error) {
    return fail(error);
  }
}
