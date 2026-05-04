import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { applySubscriptionAndRoles } from "@/lib/subscriptions";
import { approvalDecisionSchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "admin:view_all_users");
  if ("error" in auth) return auth.error;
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
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await guard(request, "admin:assign_roles");
    if ("error" in auth) return auth.error;
    const input = await parseJson(request, approvalDecisionSchema);
    const requestRecord = await prisma.subscriptionApprovalRequest.findUnique({
      where: { requestId: input.requestId },
      include: { user: true },
    });
    if (!requestRecord) return NextResponse.json({ error: "Approval request not found" }, { status: 404 });

    if (input.status === "approved") {
      await applySubscriptionAndRoles({
        userId: requestRecord.userId,
        planKey: requestRecord.planKey,
        roleNames: ["premium_user"],
        assignedBy: auth.user.userId,
      });
    }

    const updated = await prisma.subscriptionApprovalRequest.update({
      where: { requestId: input.requestId },
      data: {
        status: input.status,
        reviewedAt: new Date(),
        reviewedBy: auth.user.userId,
        reviewNote: input.reviewNote,
      },
      include: {
        user: { select: { displayName: true, username: true, email: true, subscriptionStatus: true } },
        reviewer: { select: { displayName: true, email: true } },
      },
    });
    return ok({ request: updated });
  } catch (error) {
    return fail(error);
  }
}
