import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { hashPassword } from "@/lib/auth";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { applySubscriptionAndRoles, allowedRolesForPlan } from "@/lib/subscriptions";
import { adminUserCreateSchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "admin:view_all_users");
  if ("error" in auth) return auth.error;
  const page = Math.max(1, Number(request.nextUrl.searchParams.get("page") ?? 1));
  const pageSize = Math.min(50, Math.max(5, Number(request.nextUrl.searchParams.get("pageSize") ?? 8)));
  const query = request.nextUrl.searchParams.get("query")?.trim() ?? "";
  const role = request.nextUrl.searchParams.get("role")?.trim() ?? "";
  const subscriptionStatus = request.nextUrl.searchParams.get("subscriptionStatus")?.trim() ?? "";
  const active = request.nextUrl.searchParams.get("active")?.trim() ?? "";
  const onboarding = request.nextUrl.searchParams.get("onboarding")?.trim() ?? "";
  const where: any = {
    ...(query
      ? {
        OR: [
          { displayName: { contains: query, mode: "insensitive" as const } },
          { username: { contains: query, mode: "insensitive" as const } },
          { email: { contains: query, mode: "insensitive" as const } },
          { subscriptionStatus: { contains: query, mode: "insensitive" as const } },
        ],
      }
      : {}),
    ...(role ? { userRoles: { some: { role: { roleName: role } } } } : {}),
    ...(subscriptionStatus ? { subscriptionStatus } : {}),
    ...(active === "active" ? { isActive: true } : active === "inactive" ? { isActive: false } : {}),
    ...(onboarding === "completed" ? { onboardingCompleted: true } : onboarding === "incomplete" ? { onboardingCompleted: false } : {}),
  };
  const [users, total, allUsers, roles, plans] = await Promise.all([
    prisma.user.findMany({
      where,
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
        subscriptions: {
          where: { status: "active" },
          include: { plan: true },
          orderBy: { startedAt: "desc" },
          take: 1,
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.user.count({ where }),
    prisma.user.findMany({
      select: { subscriptionStatus: true, isActive: true, userRoles: { include: { role: true } } },
    }),
    prisma.role.findMany({ orderBy: { roleName: "asc" } }),
    prisma.subscriptionPlan.findMany({ where: { isActive: true }, orderBy: { tierRank: "asc" } }),
  ]);
  const stats = {
    totalUsers: allUsers.length,
    activeUsers: allUsers.filter((user) => user.isActive).length,
    premiumUsers: allUsers.filter((user) => user.userRoles.some((entry) => entry.role.roleName === "premium_user")).length,
    coaches: allUsers.filter((user) => user.userRoles.some((entry) => entry.role.roleName === "coach")).length,
    admins: allUsers.filter((user) => user.userRoles.some((entry) => entry.role.roleName === "admin")).length,
  };
  return ok({
    users,
    roles,
    plans: plans.map((plan) => ({
      ...plan,
        allowedRoleNames: allowedRolesForPlan(plan.planKey),
      })),
    stats,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const auth = await guard(request, "admin:assign_roles");
    if ("error" in auth) return auth.error;
    const input = await parseJson(request, adminUserCreateSchema);
    const existing = await prisma.user.findFirst({
      where: { OR: [{ email: input.email.toLowerCase() }, { username: input.username }] },
    });
    if (existing) return NextResponse.json({ error: "Email or username already exists" }, { status: 409 });

    const user = await prisma.user.create({
      data: {
        email: input.email.toLowerCase(),
        username: input.username,
        displayName: input.displayName,
        passwordHash: await hashPassword(input.password),
        isActive: input.isActive,
        onboardingCompleted: input.onboardingCompleted,
        athleteProfile: { create: {} },
        nutritionTargets: {
          create: {
            effectiveDate: new Date(new Date().toISOString().slice(0, 10)),
            caloriesTarget: 2200,
            proteinGTarget: 150,
            carbsGTarget: 240,
            fatGTarget: 70,
            targetType: "admin_created",
          },
        },
      },
    });

    try {
      await applySubscriptionAndRoles({
        userId: user.userId,
        planKey: input.subscriptionPlanKey,
        roleNames: input.roleNames,
        assignedBy: auth.user.userId,
      });
    } catch (error) {
      await prisma.user.delete({ where: { userId: user.userId } });
      return NextResponse.json({ error: (error as Error).message }, { status: 422 });
    }

    const created = await prisma.user.findUnique({
      where: { userId: user.userId },
      include: {
        userRoles: { include: { role: true } },
        subscriptions: { where: { status: "active" }, include: { plan: true }, take: 1 },
      },
    });
    return ok({ user: created }, 201);
  } catch (error) {
    return fail(error);
  }
}
