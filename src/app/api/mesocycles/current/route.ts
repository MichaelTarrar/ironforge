import { ok } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { route } from "@/lib/route";

export const GET = route("workout:access_basic", async ({ me }) => {
  const mesocycle = await prisma.userMesocycle.findFirst({
    where: { userId: me.userId, status: "active" },
    include: { template: true, volumes: { orderBy: [{ weekNumber: "asc" }, { muscleGroup: "asc" }] } },
    orderBy: { startDate: "desc" },
  });
  return ok({ mesocycle });
});
