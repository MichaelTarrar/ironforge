import { NextResponse, type NextRequest } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { comparePassword, issueToken, setAuthCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  try {
    const input = await parseJson(request, loginSchema);
    const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
    if (!user || !(await comparePassword(input.password, user.passwordHash))) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }
    const token = issueToken({ userId: user.userId, email: user.email });
    await setAuthCookie(token);
    return ok({
      token,
      user: {
        userId: user.userId,
        email: user.email,
        username: user.username,
        displayName: user.displayName,
        onboardingCompleted: user.onboardingCompleted,
      },
    });
  } catch (error) {
    return fail(error);
  }
}
