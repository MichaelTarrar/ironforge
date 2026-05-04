import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { hashPassword } from "@/lib/auth";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { applySubscriptionAndRoles } from "@/lib/subscriptions";
import { adminUserUpdateSchema } from "@/lib/validators";

export async function GET(request: NextRequest, context: { params: Promise<{ userId: string }> }) {
  const auth = await guard(request, "admin:view_all_users");
  if ("error" in auth) return auth.error;
  const { userId } = await context.params;
  const user = await prisma.user.findUnique({
    where: { userId },
    select: {
      userId: true,
      email: true,
      username: true,
      displayName: true,
      subscriptionStatus: true,
      subscriptionExpiresAt: true,
      onboardingCompleted: true,
      isActive: true,
      createdAt: true,
      userRoles: { include: { role: true } },
      subscriptions: { where: { status: "active" }, include: { plan: true }, take: 1 },
      athleteProfile: true,
    },
  });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
  return ok({ user });
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ userId: string }> }) {
  try {
    const auth = await guard(request, "admin:assign_roles");
    if ("error" in auth) return auth.error;
    const { userId } = await context.params;
    const input = await parseJson(request, adminUserUpdateSchema);

    const existing = await prisma.user.findUnique({
      where: { userId },
      include: { subscriptions: { where: { status: "active" }, include: { plan: true }, take: 1 } },
    });
    if (!existing) return NextResponse.json({ error: "User not found" }, { status: 404 });

    if (input.email || input.username) {
      const duplicate = await prisma.user.findFirst({
        where: {
          userId: { not: userId },
          OR: [
            ...(input.email ? [{ email: input.email.toLowerCase() }] : []),
            ...(input.username ? [{ username: input.username }] : []),
          ],
        },
      });
      if (duplicate) return NextResponse.json({ error: "Email or username already exists" }, { status: 409 });
    }

    await prisma.user.update({
      where: { userId },
      data: {
        email: input.email?.toLowerCase(),
        username: input.username,
        displayName: input.displayName,
        passwordHash: input.password ? await hashPassword(input.password) : undefined,
        isActive: input.isActive,
        onboardingCompleted: input.onboardingCompleted,
      },
    });

    if (input.subscriptionPlanKey || input.roleNames) {
      const planKey = input.subscriptionPlanKey ?? existing.subscriptions[0]?.plan.planKey ?? "free";
      try {
        await applySubscriptionAndRoles({
          userId,
          planKey,
          roleNames: input.roleNames,
          assignedBy: auth.user.userId,
        });
      } catch (error) {
        return NextResponse.json({ error: (error as Error).message }, { status: 422 });
      }
    }

    const user = await prisma.user.findUnique({
      where: { userId },
      include: {
        userRoles: { include: { role: true } },
        subscriptions: { where: { status: "active" }, include: { plan: true }, take: 1 },
      },
    });
    return ok({ user });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ userId: string }> }) {
  try {
    const auth = await guard(request, "admin:assign_roles");
    if ("error" in auth) return auth.error;
    const { userId } = await context.params;
    if (userId === auth.user.userId) {
      return NextResponse.json({ error: "Admins cannot delete their own active account" }, { status: 422 });
    }
    const user = await prisma.user.findUnique({ where: { userId } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
    await prisma.user.delete({ where: { userId } });
    return ok({ deleted: true, userId });
  } catch (error) {
    return fail(error);
  }
}
