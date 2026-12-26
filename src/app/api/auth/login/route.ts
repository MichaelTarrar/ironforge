import { ok, parseJson } from "@/lib/api";
import { comparePassword, startSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { problem, publicRoute } from "@/lib/route";
import { loginSchema } from "@/lib/validators";

export const POST = publicRoute(async (request) => {
  const input = await parseJson(request, loginSchema);
  const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
  if (!user || !(await comparePassword(input.password, user.passwordHash))) return problem("Invalid email or password", 401);
  if (!user.isActive) return problem("Account not active", 403);
  return ok(await startSession(user.userId));
});
