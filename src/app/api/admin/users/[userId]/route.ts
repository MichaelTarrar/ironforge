import { ok, parseJson } from "@/lib/api";
import { hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { applySubscriptionAndRoles } from "@/lib/subscriptions";
import { adminUserUpdateSchema } from "@/lib/validators";

export const GET = route<{ userId: string }>("admin:view_all_users", async ({ params: { userId } }) => {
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
  if (!user) return problem("User not found", 404);
  return ok({ user });
});

export const PATCH = route<{ userId: string }>("admin:assign_roles", async ({ request, me, params: { userId } }) => {
  const input = await parseJson(request, adminUserUpdateSchema);

  const existing = await prisma.user.findUnique({
    where: { userId },
    include: { subscriptions: { where: { status: "active" }, include: { plan: true }, take: 1 } },
  });
  if (!existing) return problem("User not found", 404);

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
    if (duplicate) return problem("Email or username already exists", 409);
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
        assignedBy: me.userId,
      });
    } catch (error) {
      return problem((error as Error).message, 422);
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
});

export const DELETE = route<{ userId: string }>("admin:assign_roles", async ({ me, params: { userId } }) => {
  if (userId === me.userId) {
    return problem("Admins cannot delete their own active account", 422);
  }
  const user = await prisma.user.findUnique({ where: { userId } });
  if (!user) return problem("User not found", 404);
  await prisma.user.delete({ where: { userId } });
  return ok({ deleted: true, userId });
});
