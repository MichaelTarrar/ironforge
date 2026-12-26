import { ok } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { route } from "@/lib/route";

export const GET = route("adaptive:access_engine", async ({ me }) => {
  const recommendations = await prisma.algorithmAdjustment.findMany({
    where: { userId: me.userId },
    include: { exercise: true, session: true },
    orderBy: { appliedAt: "desc" },
    take: 20,
  });
  return ok({ recommendations });
});
