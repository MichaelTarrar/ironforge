import { ok, parseJson } from "@/lib/api";
import { hashPassword, startSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { problem, publicRoute } from "@/lib/route";
import { createDefaultFreeSubscription } from "@/lib/subscriptions";
import { registerSchema } from "@/lib/validators";

export const POST = publicRoute(async (request) => {
  const input = await parseJson(request, registerSchema);
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: input.email.toLowerCase() }, { username: input.username }] },
  });
  if (existing) return problem("Email or username already exists", 409);

  const user = await prisma.user.create({
    data: {
      email: input.email.toLowerCase(),
      username: input.username,
      displayName: input.displayName,
      passwordHash: await hashPassword(input.password),
      athleteProfile: { create: {} },
      nutritionTargets: {
        create: {
          effectiveDate: new Date(new Date().toISOString().slice(0, 10)),
          caloriesTarget: 2200,
          proteinGTarget: 150,
          carbsGTarget: 240,
          fatGTarget: 70,
          targetType: "starter_free",
        },
      },
    },
    select: { userId: true },
  });
  await createDefaultFreeSubscription(user.userId);
  if (input.requestedPlan !== "free") {
    await prisma.subscriptionRequest.create({
      data: {
        userId: user.userId,
        requestedPlan: input.requestedPlan,
        billingDuration: input.billingDuration,
        status: "pending",
        userMessage: input.subscriptionMessage || "Requested during account creation",
      },
    });
  }
  return ok(await startSession(user.userId), 201);
});
