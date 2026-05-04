import type { NextRequest } from "next/server";
import { ok } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "admin:view_all_users");
  if ("error" in auth) return auth.error;
  const requests = await prisma.subscriptionRequest.findMany({
    include: {
      user: {
        select: {
          userId: true,
          displayName: true,
          username: true,
          email: true,
          subscriptionStatus: true,
          isActive: true,
          subscriptions: { where: { status: "active" }, include: { plan: true }, take: 1 },
        },
      },
      reviewer: { select: { displayName: true, email: true } },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
  });
  const stats = {
    pending: requests.filter((requestRecord) => requestRecord.status === "pending").length,
    approved: requests.filter((requestRecord) => requestRecord.status === "approved").length,
    rejected: requests.filter((requestRecord) => requestRecord.status === "rejected").length,
  };
  return ok({ requests, stats });
}
