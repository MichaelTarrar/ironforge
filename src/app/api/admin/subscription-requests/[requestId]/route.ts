import { ok, parseJson } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { applySubscriptionAndRoles } from "@/lib/subscriptions";
import { adminSubscriptionRequestDecisionSchema } from "@/lib/validators";

const roleForPlan: Record<string, string[]> = {
  free: ["free_user"],
  premium: ["premium_user"],
  coach_pro: ["coach"],
};

export const PATCH = route<{ requestId: string }>("admin:assign_roles", async ({ request, me, params: { requestId } }) => {
  const input = await parseJson(request, adminSubscriptionRequestDecisionSchema);
  const requestRecord = await prisma.subscriptionRequest.findUnique({ where: { requestId }, include: { user: true } });
  if (!requestRecord) return problem("Subscription request not found", 404);
  if (requestRecord.status !== "pending") return problem(`Request is already ${requestRecord.status}`, 422);

  if (input.status === "approved") {
    await applySubscriptionAndRoles({
      userId: requestRecord.userId,
      planKey: requestRecord.requestedPlan,
      roleNames: roleForPlan[requestRecord.requestedPlan] ?? ["premium_user"],
      assignedBy: me.userId,
      billingDuration: requestRecord.billingDuration,
      source: "subscription_request",
    });
  }

  const updated = await prisma.subscriptionRequest.update({
    where: { requestId },
    data: {
      status: input.status,
      adminMessage: input.adminMessage,
      reviewedAt: new Date(),
      reviewedBy: me.userId,
    },
    include: {
      user: { select: { displayName: true, username: true, email: true, subscriptionStatus: true } },
      reviewer: { select: { displayName: true, email: true } },
    },
  });
  return ok({ request: updated });
});
