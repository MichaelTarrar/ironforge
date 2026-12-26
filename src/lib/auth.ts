import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { authCookieName } from "./auth-cookie";
import { prisma } from "./prisma";

export type SessionUser = {
  userId: string;
  email: string;
  username: string;
  displayName: string;
  subscriptionStatus: string;
  onboardingCompleted: boolean;
  roles: string[];
  permissions: string[];
};

const sessionSeconds = 60 * 60 * 24 * 7;

function secret() {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error("JWT_SECRET is not configured");
  return value;
}

export function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export function comparePassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

/** Loads an active user with their current roles and permissions. */
async function loadSessionUser(userId: string): Promise<SessionUser | null> {
  const [user, userRoles] = await Promise.all([
    prisma.user.findFirst({
      where: { userId, isActive: true },
      select: { userId: true, email: true, username: true, displayName: true, subscriptionStatus: true, onboardingCompleted: true },
    }),
    prisma.userRole.findMany({
      where: { userId, OR: [{ expiresAt: null }, { expiresAt: { isSet: false } }, { expiresAt: { gt: new Date() } }] },
      include: { role: { include: { rolePermissions: { include: { permission: true } } } } },
    }),
  ]);
  if (!user) return null;
  return {
    ...user,
    roles: userRoles.map((entry) => entry.role.roleName),
    permissions: [...new Set(userRoles.flatMap((entry) => entry.role.rolePermissions.map((item) => item.permission.permissionKey)))],
  };
}

export async function getSessionUser(request: NextRequest) {
  const header = request.headers.get("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : request.cookies.get(authCookieName)?.value;
  if (!token) return null;
  let userId: string;
  try {
    userId = (jwt.verify(token, secret()) as { userId: string }).userId;
  } catch {
    return null;
  }
  return loadSessionUser(userId);
}

/** Signs the user in, or refreshes their session after a role or profile change. */
export async function startSession(userId: string) {
  const session = await loadSessionUser(userId);
  if (!session) throw new Error("Cannot start a session for a missing or inactive user");
  const { roles, permissions, ...user } = session;
  const token = jwt.sign({ userId, email: user.email, roles, permissions, subscriptionStatus: user.subscriptionStatus, onboardingCompleted: user.onboardingCompleted }, secret(), { expiresIn: sessionSeconds });
  await writeCookie(token, sessionSeconds);
  return { token, user: { ...user, roles }, roles, permissions };
}

export function endSession() {
  return writeCookie("", 0);
}

async function writeCookie(value: string, maxAge: number) {
  (await cookies()).set(authCookieName, value, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge });
}
