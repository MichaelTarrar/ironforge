import { addMonths, addYears } from "date-fns";
import { prisma } from "./prisma";

export const planRoleAccess: Record<string, string[]> = {
  free: ["free_user"],
  premium: ["free_user", "premium_user"],
  coach_pro: ["coach"],
  creator: ["content_creator"],
  moderator: ["content_creator", "moderator"],
  admin_internal: ["admin"],
};

export const subscriptionStatusByPlan: Record<string, string> = {
  free: "free",
  premium: "premium",
  coach_pro: "coach",
  creator: "creator",
  moderator: "moderator",
  admin_internal: "admin",
};

export function allowedRolesForPlan(planKey: string) {
  return planRoleAccess[planKey] ?? planRoleAccess.free;
}

export function normalizeRolesForPlan(planKey: string, roleNames?: string[]) {
  const allowed = allowedRolesForPlan(planKey);
  const requested = roleNames?.length ? roleNames : [allowed[allowed.length - 1]];
  const invalid = requested.filter((roleName) => !allowed.includes(roleName));
  if (invalid.length) {
    throw new Error(`Roles not allowed for ${planKey}: ${invalid.join(", ")}`);
  }
  return [...new Set(requested)];
}

export async function applySubscriptionAndRoles({
  userId,
  planKey,
  roleNames,
  assignedBy,
  billingDuration,
  source = "admin",
}: {
  userId: string;
  planKey: string;
  roleNames?: string[];
  assignedBy?: string;
  billingDuration?: string;
  source?: string;
}) {
  const plan = await prisma.subscriptionPlan.findUnique({ where: { planKey } });
  if (!plan || !plan.isActive) throw new Error(`Subscription plan is unavailable: ${planKey}`);

  const normalizedRoles = normalizeRolesForPlan(planKey, roleNames);
  const roles = await prisma.role.findMany({ where: { roleName: { in: normalizedRoles } } });
  if (roles.length !== normalizedRoles.length) throw new Error("One or more selected roles do not exist");
  const periodEnd =
    plan.planKey === "free"
      ? null
      : billingDuration === "monthly"
        ? addMonths(new Date(), 1)
        : billingDuration === "3_months"
          ? addMonths(new Date(), 3)
          : billingDuration === "6_months"
            ? addMonths(new Date(), 6)
            : addYears(new Date(), 1);

  await prisma.$transaction([
    prisma.userSubscription.updateMany({
      where: { userId, status: "active" },
      data: { status: "replaced", canceledAt: new Date() },
    }),
    prisma.userSubscription.create({
      data: {
        userId,
        planId: plan.planId,
        status: "active",
        startedAt: new Date(),
        currentPeriodEnd: periodEnd,
        source,
      },
    }),
    prisma.user.update({
      where: { userId },
      data: {
        subscriptionStatus: subscriptionStatusByPlan[plan.planKey] ?? plan.planKey,
        subscriptionExpiresAt: periodEnd,
      },
    }),
    prisma.userRole.deleteMany({ where: { userId } }),
    prisma.userRole.createMany({
      data: roles.map((role) => ({ userId, roleId: role.roleId, assignedBy })),
    }),
  ]);

  return { plan, roles };
}

export async function createDefaultFreeSubscription(userId: string) {
  return applySubscriptionAndRoles({ userId, planKey: "free", roleNames: ["free_user"] });
}
