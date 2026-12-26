import { ok, parseJson } from "@/lib/api";
import { comparePassword, hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { changePasswordSchema } from "@/lib/validators";

export const POST = route(null, async ({ request, me }) => {
  const input = await parseJson(request, changePasswordSchema);
  const user = await prisma.user.findUnique({
    where: { userId: me.userId },
    select: { userId: true, passwordHash: true },
  });
  if (!user) return problem("Authentication required", 401);
  const currentMatches = await comparePassword(input.currentPassword, user.passwordHash);
  if (!currentMatches) return problem("Current password is incorrect", 401);
  await prisma.user.update({
    where: { userId: user.userId },
    data: { passwordHash: await hashPassword(input.newPassword) },
    select: { userId: true },
  });
  return ok({ success: true });
});
