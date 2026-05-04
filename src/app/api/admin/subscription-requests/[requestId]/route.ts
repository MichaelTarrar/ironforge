import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { applySubscriptionAndRoles } from "@/lib/subscriptions";
import { adminSubscriptionRequestDecisionSchema } from "@/lib/validators";

const roleForPlan: Record<string, string[]> = {
  free: ["free_user"],
  premium: ["premium_user"],
  coach_pro: ["coach"],
};

export async function PATCH(request: NextRequest, context: { params: Promise<{ requestId: string }> }) {
  try {
    const auth = await guard(request, "admin:assign_roles");
    if ("error" in auth) return auth.error;
    const { requestId } = await context.params;
    const input = await parseJson(request, adminSubscriptionRequestDecisionSchema);
    const requestRecord = await prisma.subscriptionRequest.findUnique({ where: { requestId }, include: { user: true } });
    if (!requestRecord) return NextResponse.json({ error: "Subscription request not found" }, { status: 404 });
    if (requestRecord.status !== "pending") return NextResponse.json({ error: `Request is already ${requestRecord.status}` }, { status: 422 });

    if (input.status === "approved") {
      await applySubscriptionAndRoles({
        userId: requestRecord.userId,
        planKey: requestRecord.requestedPlan,
        roleNames: roleForPlan[requestRecord.requestedPlan] ?? ["premium_user"],
        assignedBy: auth.user.userId,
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
        reviewedBy: auth.user.userId,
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
