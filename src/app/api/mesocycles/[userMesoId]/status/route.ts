import { ok, parseJson } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { mesocycleStatusSchema } from "@/lib/validators";

export const PATCH = route<{ userMesoId: string }>("workout:access_basic", async ({ request, me, params: { userMesoId } }) => {
  const input = await parseJson(request, mesocycleStatusSchema);
  const existing = await prisma.userMesocycle.findFirst({ where: { userMesoId, userId: me.userId } });
  if (!existing) return problem("Mesocycle not found", 404);
  if (input.status === "active") {
    await prisma.userMesocycle.updateMany({
      where: { userId: me.userId, status: "active", NOT: { userMesoId } },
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
});
