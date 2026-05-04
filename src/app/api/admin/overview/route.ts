import type { NextRequest } from "next/server";
import { ok } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "admin:view_all_users");
  if ("error" in auth) return auth.error;
  const [users, activeUsers, premiumUsers, coaches, foodItems, exercises, workoutSessions, nutritionLogs, roles, permissions, recentUsers] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { isActive: true } }),
    prisma.user.count({ where: { userRoles: { some: { role: { roleName: "premium_user" } } } } }),
    prisma.user.count({ where: { userRoles: { some: { role: { roleName: "coach" } } } } }),
    prisma.foodItem.count(),
    prisma.exercise.count(),
    prisma.workoutSession.count(),
    prisma.dailyNutritionLog.count(),
    prisma.role.count(),
    prisma.permission.count(),
    prisma.user.findMany({
      select: { userId: true, displayName: true, email: true, subscriptionStatus: true, createdAt: true, isActive: true },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
  ]);
  return ok({
    counts: { users, activeUsers, premiumUsers, coaches, foodItems, exercises, workoutSessions, nutritionLogs, roles, permissions },
    recentUsers,
    systemHealth: { database: "connected", prisma: "ready", api: "online" },
  });
}
