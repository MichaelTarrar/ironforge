import { ok, parseJson } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { subscriptionRequestSchema } from "@/lib/validators";

export const POST = route(null, async ({ request, me }) => {
  const input = await parseJson(request, subscriptionRequestSchema);
  const pending = await prisma.subscriptionRequest.findFirst({
    where: { userId: me.userId, status: "pending" },
  });
  if (pending) return problem("You already have a pending subscription request", 409);
  const requestRecord = await prisma.subscriptionRequest.create({
    data: {
      userId: me.userId,
      requestedPlan: input.requestedPlan,
      billingDuration: input.billingDuration,
      userMessage: input.userMessage,
    },
  });
  return ok({ request: requestRecord }, 201);
});
