import { NextResponse, type NextRequest } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { hashPassword, issueToken, setAuthCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveUserPermissions } from "@/lib/permissions";
import { createDefaultFreeSubscription } from "@/lib/subscriptions";
import { registerSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  try {
    const input = await parseJson(request, registerSchema);
    const existing = await prisma.user.findFirst({
      where: { OR: [{ email: input.email }, { username: input.username }] },
    });
    if (existing) return NextResponse.json({ error: "Email or username already exists" }, { status: 409 });

    const freeRole = await prisma.role.findUnique({ where: { roleName: "free_user" } });
    const freePlan = await prisma.subscriptionPlan.findUnique({ where: { planKey: "free" } });
    if (!freeRole || !freePlan) return NextResponse.json({ error: "Seed roles and plans first with npm run db:seed" }, { status: 500 });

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
      select: { userId: true, email: true, username: true, displayName: true, onboardingCompleted: true },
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
    const permissions = await resolveUserPermissions(user.userId);
    const token = issueToken({
      userId: user.userId,
      email: user.email,
      permissions: [...permissions],
      roles: ["free_user"],
      subscriptionStatus: "free",
      onboardingCompleted: user.onboardingCompleted,
    });
    await setAuthCookie(token);
    return ok({ token, user, permissions: [...permissions], roles: ["free_user"] }, 201);
  } catch (error) {
    return fail(error);
  }
}
