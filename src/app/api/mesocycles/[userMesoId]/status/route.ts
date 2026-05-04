import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { mesocycleStatusSchema } from "@/lib/validators";

export async function PATCH(request: NextRequest, context: { params: Promise<{ userMesoId: string }> }) {
  try {
    const auth = await guard(request, "workout:access_basic");
    if ("error" in auth) return auth.error;
    const { userMesoId } = await context.params;
    const input = await parseJson(request, mesocycleStatusSchema);
    const existing = await prisma.userMesocycle.findFirst({ where: { userMesoId, userId: auth.user.userId } });
    if (!existing) return NextResponse.json({ error: "Mesocycle not found" }, { status: 404 });
    if (input.status === "active") {
      await prisma.userMesocycle.updateMany({
        where: { userId: auth.user.userId, status: "active", NOT: { userMesoId } },
        data: { status: "paused" },
      });
    }
    const mesocycle = await prisma.userMesocycle.update({
      where: { userMesoId },
      data: {
        status: input.status,
        actualEndDate: ["completed", "cancelled"].includes(input.status) ? new Date() : input.status === "active" || input.status === "paused" ? null : undefined,
      },
      include: { template: true },
    });
    return ok({ mesocycle });
  } catch (error) {
    return fail(error);
  }
}
