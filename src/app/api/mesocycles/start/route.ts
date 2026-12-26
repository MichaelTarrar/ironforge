import { addWeeks } from "date-fns";
import { NextResponse } from "next/server";
import { ok, parseJson } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { startMesoSchema } from "@/lib/validators";

export const POST = route("workout:access_basic", async ({ request, me }) => {
  const input = await parseJson(request, startMesoSchema);
  const template = await prisma.mesocycleTemplate.findUnique({ where: { templateId: input.templateId } });
  if (!template) return problem("Template not found", 404);
  if (template.isPremium && !me.permissions.includes("workout:access_premium")) {
    return problem("Premium template requires workout:access_premium", 403);
  }
  const activeMesocycle = await prisma.userMesocycle.findFirst({
    where: { userId: me.userId, status: "active" },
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
      userId: me.userId,
      templateId: template.templateId,
      startDate,
      projectedEndDate: addWeeks(startDate, template.durationWeeks),
      totalWeeks: template.durationWeeks,
    },
    include: { template: true },
  });
  return ok({ mesocycle }, 201);
});
