import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { authCookieName } from "./auth-cookie";
import { prisma } from "./prisma";

export type AuthPayload = {
  userId: string;
  email: string;
  roles?: string[];
  permissions?: string[];
  subscriptionStatus?: string;
  onboardingCompleted?: boolean;
};

export { authCookieName };

function secret() {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error("JWT_SECRET is not configured");
  return value;
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function comparePassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function issueToken(payload: AuthPayload) {
  return jwt.sign(payload, secret(), { expiresIn: "7d" });
}

export function verifyToken(token: string) {
  return jwt.verify(token, secret()) as AuthPayload;
}

export async function getTokenFromRequest(request: NextRequest) {
  const bearer = request.headers.get("authorization");
  if (bearer?.startsWith("Bearer ")) return bearer.slice(7);
  return request.cookies.get(authCookieName)?.value;
}

export async function getCurrentUser(request: NextRequest) {
  const token = await getTokenFromRequest(request);
  if (!token) return null;
  try {
    const payload = verifyToken(token);
    return prisma.user.findFirst({
      where: { userId: payload.userId, isActive: true },
      select: {
        userId: true,
        email: true,
        username: true,
        displayName: true,
        subscriptionStatus: true,
        onboardingCompleted: true,
      },
    });
  } catch {
    return null;
  }
}

export async function setAuthCookie(token: string) {
  const store = await cookies();
  store.set(authCookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearAuthCookie() {
  const store = await cookies();
  store.set(authCookieName, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}
