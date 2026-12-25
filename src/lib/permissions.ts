import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getCurrentUser } from "./auth";
import { prisma } from "./prisma";

export function isManagementRoleName(roleName: string) {
  return roleName === "admin" || roleName === "coach";
}

export function hasManagementRole(roleNames: string[]) {
  return roleNames.some((roleName) => isManagementRoleName(roleName));
}

export async function resolveUserRoleNames(userId: string) {
  const roles = await prisma.userRole.findMany({
    where: {
      userId,
      OR: [{ expiresAt: null }, { expiresAt: { isSet: false } }, { expiresAt: { gt: new Date() } }],
    },
    include: { role: true },
  });
  return roles.map((entry) => entry.role.roleName);
}

export async function resolveUserPermissions(userId: string) {
  const roles = await prisma.userRole.findMany({
    where: {
      userId,
      OR: [{ expiresAt: null }, { expiresAt: { isSet: false } }, { expiresAt: { gt: new Date() } }],
    },
    include: {
      role: {
        include: {
          rolePermissions: {
            include: { permission: true },
          },
        },
      },
    },
  });

  return new Set(
    roles.flatMap((role) =>
      role.role.rolePermissions.map((entry) => entry.permission.permissionKey),
    ),
  );
}

export async function requirePermission(userId: string, permissionKey: string) {
  const permissions = await resolveUserPermissions(userId);
  return permissions.has(permissionKey);
}

export async function authenticate(request: NextRequest) {
  const user = await getCurrentUser(request);
  if (!user) return { error: NextResponse.json({ error: "Authentication required" }, { status: 401 }) };
  return { user };
}

export async function guard(request: NextRequest, permissionKey: string) {
  const auth = await authenticate(request);
  if ("error" in auth) return auth;
  const allowed = await requirePermission(auth.user.userId, permissionKey);
  if (!allowed) return { error: NextResponse.json({ error: `Missing permission: ${permissionKey}` }, { status: 403 }) };
  return auth;
}

export async function ensureOwnResourceOrCoachConsent({
  actorUserId,
  ownerUserId,
  access,
}: {
  actorUserId: string;
  ownerUserId: string;
  access: "nutrition" | "workouts" | "metrics";
}) {
  if (actorUserId === ownerUserId) return true;
  const relationship = await prisma.coachClientRelationship.findFirst({
    where: {
      coachUserId: actorUserId,
      clientUserId: ownerUserId,
      status: "active",
      clientConsent: true,
      ...(access === "nutrition" ? { accessNutrition: true } : {}),
      ...(access === "workouts" ? { accessWorkouts: true } : {}),
      ...(access === "metrics" ? { accessMetrics: true } : {}),
    },
  });
  return Boolean(relationship);
}

export function forbidden(message = "Forbidden") {
  return NextResponse.json({ error: message }, { status: 403 });
}
