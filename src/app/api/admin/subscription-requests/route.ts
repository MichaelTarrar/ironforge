import { ok } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { route } from "@/lib/route";

export const GET = route("admin:view_all_users", async () => {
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
});
