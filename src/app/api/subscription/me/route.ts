import type { NextRequest } from "next/server";
import { ok } from "@/lib/api";
import { authenticate } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await authenticate(request);
  if ("error" in auth) return auth.error;
  const [subscription, requests, plans] = await Promise.all([
    prisma.userSubscription.findFirst({
      where: { userId: auth.user.userId, status: "active" },
      include: { plan: true },
      orderBy: { startedAt: "desc" },
    }),
    prisma.subscriptionRequest.findMany({
      where: { userId: auth.user.userId },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.subscriptionPlan.findMany({ where: { isActive: true }, orderBy: { tierRank: "asc" } }),
  ]);
  return ok({ user: auth.user, subscription, requests, latestRequest: requests[0] ?? null, plans });
}
