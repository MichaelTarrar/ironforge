import { NextResponse, type NextRequest } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { hashPassword, issueToken, setAuthCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  try {
    const input = await parseJson(request, registerSchema);
    const existing = await prisma.user.findFirst({
      where: { OR: [{ email: input.email }, { username: input.username }] },
    });
    if (existing) return NextResponse.json({ error: "Email or username already exists" }, { status: 409 });

    const freeRole = await prisma.role.findUnique({ where: { roleName: "free_user" } });
    if (!freeRole) return NextResponse.json({ error: "Seed roles first with npm run db:seed" }, { status: 500 });

    const user = await prisma.user.create({
      data: {
        email: input.email.toLowerCase(),
        username: input.username,
        displayName: input.displayName,
        passwordHash: await hashPassword(input.password),
        athleteProfile: { create: {} },
        userRoles: { create: { roleId: freeRole.roleId } },
      },
      select: { userId: true, email: true, username: true, displayName: true, onboardingCompleted: true },
    });
    const token = issueToken({ userId: user.userId, email: user.email });
    await setAuthCookie(token);
    return ok({ token, user }, 201);
  } catch (error) {
    return fail(error);
  }
}
