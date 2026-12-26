import { ok } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { route } from "@/lib/route";

export const GET = route("workout:log_session", async ({ me }) => {
  const sessions = await prisma.workoutSession.findMany({
    where: { userId: me.userId },
    include: { sets: { include: { exercise: true } }, template: true, dayTemplate: true },
    orderBy: { startedAt: "desc" },
    take: 30,
  });
  return ok({ sessions });
});
