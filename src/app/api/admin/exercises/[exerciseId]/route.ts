import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { exerciseSchema } from "@/lib/validators";

export async function GET(request: NextRequest, context: { params: Promise<{ exerciseId: string }> }) {
  const auth = await guard(request, "admin:view_all_users");
  if ("error" in auth) return auth.error;
  const { exerciseId } = await context.params;
  const exercise = await prisma.exercise.findUnique({ where: { exerciseId }, include: { creator: { select: { displayName: true, email: true } } } });
  if (!exercise) return NextResponse.json({ error: "Exercise not found" }, { status: 404 });
  return ok({ exercise });
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ exerciseId: string }> }) {
  try {
    const auth = await guard(request, "admin:manage_food_db");
    if ("error" in auth) return auth.error;
    const { exerciseId } = await context.params;
    const input = exerciseSchema.partial().parse(await request.json().catch(() => ({})));
    const exercise = await prisma.exercise.update({
      where: { exerciseId },
      data: { ...input, demoVideoUrl: input.demoVideoUrl || undefined },
    });
    return ok({ exercise });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ exerciseId: string }> }) {
  try {
    const auth = await guard(request, "admin:manage_food_db");
    if ("error" in auth) return auth.error;
    const { exerciseId } = await context.params;
    await prisma.exercise.delete({ where: { exerciseId } });
    return ok({ deleted: true, exerciseId });
  } catch (error) {
    return fail(error);
  }
}
