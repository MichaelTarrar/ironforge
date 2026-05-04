import { NextResponse, type NextRequest } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { comparePassword, hashPassword } from "@/lib/auth";
import { authenticate } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { changePasswordSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  try {
    const auth = await authenticate(request);
    if ("error" in auth) return auth.error;
    const input = await parseJson(request, changePasswordSchema);
    const user = await prisma.user.findUnique({
      where: { userId: auth.user.userId },
      select: { userId: true, passwordHash: true },
    });
    if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    const currentMatches = await comparePassword(input.currentPassword, user.passwordHash);
    if (!currentMatches) return NextResponse.json({ error: "Current password is incorrect" }, { status: 401 });
    await prisma.user.update({
      where: { userId: user.userId },
      data: { passwordHash: await hashPassword(input.newPassword) },
      select: { userId: true },
    });
    return ok({ success: true });
  } catch (error) {
    return fail(error);
  }
}
