import { ok } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { route } from "@/lib/route";

export const GET = route("workout:access_basic", async ({ me }) => {
  const mesocycles = await prisma.userMesocycle.findMany({
    where: { userId: me.userId },
    include: { template: true, volumes: { orderBy: [{ weekNumber: "asc" }, { muscleGroup: "asc" }] } },
    orderBy: [{ status: "asc" }, { startDate: "desc" }],
  });
  return ok({
    current: mesocycles.filter((item) => item.status === "active"),
    paused: mesocycles.filter((item) => item.status === "paused"),
    completed: mesocycles.filter((item) => item.status === "completed"),
    cancelled: mesocycles.filter((item) => item.status === "cancelled"),
    archived: mesocycles.filter((item) => item.status === "archived"),
    mesocycles,
  });
});
