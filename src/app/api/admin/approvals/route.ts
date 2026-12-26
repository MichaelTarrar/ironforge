import { ok, parseJson } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { applySubscriptionAndRoles } from "@/lib/subscriptions";
import { approvalDecisionSchema } from "@/lib/validators";

export const GET = route("admin:view_all_users", async () => {
  const requests = await prisma.subscriptionApprovalRequest.findMany({
    include: {
      user: {
        select: {
          userId: true,
          displayName: true,
          username: true,
          email: true,
          subscriptionStatus: true,
          isActive: true,
        },
      },
      reviewer: { select: { displayName: true, email: true } },
    },
    orderBy: { requestedAt: "desc" },
    take: 100,
  });
  const statusRank: Record<string, number> = { pending: 0, approved: 1, denied: 2 };
  const sortedRequests = requests.sort((left, right) => {
    const byStatus = (statusRank[left.status] ?? 9) - (statusRank[right.status] ?? 9);
    if (byStatus) return byStatus;
    return right.requestedAt.getTime() - left.requestedAt.getTime();
  });
  const stats = {
    pending: requests.filter((requestRecord) => requestRecord.status === "pending").length,
    approved: requests.filter((requestRecord) => requestRecord.status === "approved").length,
    denied: requests.filter((requestRecord) => requestRecord.status === "denied").length,
  };
  return ok({ requests: sortedRequests, stats });
});

export const PATCH = route("admin:assign_roles", async ({ request, me }) => {
  const input = await parseJson(request, approvalDecisionSchema);
  const requestRecord = await prisma.subscriptionApprovalRequest.findUnique({
    where: { requestId: input.requestId },
    include: { user: true },
  });
  if (!requestRecord) return problem("Approval request not found", 404);

  if (input.status === "approved") {
    await applySubscriptionAndRoles({
      userId: requestRecord.userId,
      planKey: requestRecord.planKey,
      roleNames: ["premium_user"],
      assignedBy: me.userId,
    });
  }

  const updated = await prisma.subscriptionApprovalRequest.update({
    where: { requestId: input.requestId },
    data: {
      status: input.status,
      reviewedAt: new Date(),
      reviewedBy: me.userId,
      reviewNote: input.reviewNote,
    },
    include: {
      user: { select: { displayName: true, username: true, email: true, subscriptionStatus: true } },
      reviewer: { select: { displayName: true, email: true } },
    },
  });
  return ok({ request: updated });
});
