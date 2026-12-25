import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok } from "@/lib/api";
import { assertBarcodeFree } from "@/lib/barcodes";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { foodSchema } from "@/lib/validators";

export async function GET(request: NextRequest, context: { params: Promise<{ foodId: string }> }) {
  const auth = await guard(request, "admin:view_all_users");
  if ("error" in auth) return auth.error;
  const { foodId } = await context.params;
  const food = await prisma.foodItem.findUnique({ where: { foodId }, include: { creator: { select: { displayName: true, email: true } } } });
  if (!food) return NextResponse.json({ error: "Food not found" }, { status: 404 });
  return ok({ food });
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ foodId: string }> }) {
  try {
    const auth = await guard(request, "admin:manage_food_db");
    if ("error" in auth) return auth.error;
    const { foodId } = await context.params;
    const input = foodSchema.partial().parse(await request.json().catch(() => ({})));
    await assertBarcodeFree(input.barcode, foodId);
    const food = await prisma.foodItem.update({
      where: { foodId },
      data: { ...input, barcode: input.barcode === "" ? null : input.barcode, brand: input.brand === "" ? null : input.brand },
    });
    return ok({ food });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ foodId: string }> }) {
  try {
    const auth = await guard(request, "admin:manage_food_db");
    if ("error" in auth) return auth.error;
    const { foodId } = await context.params;
    await prisma.foodItem.delete({ where: { foodId } });
    return ok({ deleted: true, foodId });
  } catch (error) {
    return fail(error);
  }
}
