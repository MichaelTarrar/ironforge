import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { setSchema } from "@/lib/validators";

export async function PATCH(request: NextRequest, context: { params: Promise<{ setId: string }> }) {
  try {
    const auth = await guard(request, "workout:log_session");
    if ("error" in auth) return auth.error;
    const { setId } = await context.params;
    const existing = await prisma.sessionSet.findFirst({ where: { setId, session: { userId: auth.user.userId } } });
    if (!existing) return NextResponse.json({ error: "Workout set not found" }, { status: 404 });
    const input = setSchema.partial().parse(await request.json().catch(() => ({})));
    const set = await prisma.sessionSet.update({
      where: { setId },
      data: input,
      include: { exercise: true },
    });
    return ok({ set });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ setId: string }> }) {
  try {
    const auth = await guard(request, "workout:log_session");
    if ("error" in auth) return auth.error;
    const { setId } = await context.params;
    const existing = await prisma.sessionSet.findFirst({ where: { setId, session: { userId: auth.user.userId } } });
    if (!existing) return NextResponse.json({ error: "Workout set not found" }, { status: 404 });
    await prisma.sessionSet.delete({ where: { setId } });
    return ok({ deleted: true, setId });
  } catch (error) {
    return fail(error);
  }
}
