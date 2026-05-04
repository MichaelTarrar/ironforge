import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { addWeeks } from "date-fns";
import { fail, ok, parseJson } from "@/lib/api";
import { guard, resolveUserPermissions } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { startMesoSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  try {
    const auth = await guard(request, "workout:access_basic");
    if ("error" in auth) return auth.error;
    const input = await parseJson(request, startMesoSchema);
    const template = await prisma.mesocycleTemplate.findUnique({ where: { templateId: input.templateId } });
    if (!template) return NextResponse.json({ error: "Template not found" }, { status: 404 });
    const permissions = await resolveUserPermissions(auth.user.userId);
    if (template.isPremium && !permissions.has("workout:access_premium")) {
      return NextResponse.json({ error: "Premium template requires workout:access_premium" }, { status: 403 });
    }
    const activeMesocycle = await prisma.userMesocycle.findFirst({
      where: { userId: auth.user.userId, status: "active" },
      include: { template: true },
      orderBy: { startDate: "desc" },
    });
    if (activeMesocycle) {
      if (!input.actionOnActive || input.actionOnActive === "keep") {
        return NextResponse.json({
          error: "You already have an active mesocycle. Choose pause, complete, cancel, or keep current.",
          activeMesocycle,
          actionRequired: true,
        }, { status: 409 });
      }
      const nextStatus = input.actionOnActive === "pause" ? "paused" : input.actionOnActive === "complete" ? "completed" : "cancelled";
      await prisma.userMesocycle.update({
        where: { userMesoId: activeMesocycle.userMesoId },
        data: {
          status: nextStatus,
          actualEndDate: nextStatus === "completed" || nextStatus === "cancelled" ? new Date() : null,
        },
      });
    }
    const startDate = input.startDate ? new Date(input.startDate) : new Date();
    const mesocycle = await prisma.userMesocycle.create({
      data: {
        userId: auth.user.userId,
        templateId: template.templateId,
        startDate,
        projectedEndDate: addWeeks(startDate, template.durationWeeks),
        totalWeeks: template.durationWeeks,
      },
      include: { template: true },
    });
    return ok({ mesocycle }, 201);
  } catch (error) {
    return fail(error);
  }
}
