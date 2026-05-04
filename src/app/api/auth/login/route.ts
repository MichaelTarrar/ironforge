import { NextResponse, type NextRequest } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { comparePassword, issueToken, setAuthCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveUserPermissions } from "@/lib/permissions";
import { loginSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  try {
    const input = await parseJson(request, loginSchema);
    const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
    if (!user || !(await comparePassword(input.password, user.passwordHash))) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }
    if (!user.isActive) return NextResponse.json({ error: "Account not active" }, { status: 403 });
    const [permissions, roles] = await Promise.all([
      resolveUserPermissions(user.userId),
      prisma.userRole.findMany({ where: { userId: user.userId }, include: { role: true } }),
    ]);
    const token = issueToken({
      userId: user.userId,
      email: user.email,
      permissions: [...permissions],
      roles: roles.map((entry) => entry.role.roleName),
      subscriptionStatus: user.subscriptionStatus,
      onboardingCompleted: user.onboardingCompleted,
    });
    await setAuthCookie(token);
    return ok({
      token,
      user: {
        userId: user.userId,
        email: user.email,
        username: user.username,
        displayName: user.displayName,
        onboardingCompleted: user.onboardingCompleted,
        subscriptionStatus: user.subscriptionStatus,
      },
      permissions: [...permissions],
      roles: roles.map((entry) => entry.role.roleName),
    });
  } catch (error) {
    return fail(error);
  }
}
