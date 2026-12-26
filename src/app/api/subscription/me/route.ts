import { ok } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { route } from "@/lib/route";

export const GET = route(null, async ({ me }) => {
  const [subscription, requests, plans] = await Promise.all([
    prisma.userSubscription.findFirst({
      where: { userId: me.userId, status: "active" },
      include: { plan: true },
      orderBy: { startedAt: "desc" },
    }),
    prisma.subscriptionRequest.findMany({
      where: { userId: me.userId },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.subscriptionPlan.findMany({ where: { isActive: true }, orderBy: { tierRank: "asc" } }),
  ]);
  return ok({ user: me, subscription, requests, latestRequest: requests[0] ?? null, plans });
});
