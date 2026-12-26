import { ok } from "@/lib/api";
import { hasManagementRole } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";

export const GET = route("workout:log_session", async ({ me }) => {
  if (hasManagementRole(me.roles)) {
    return problem("Coaches and admins cannot track personal records in this account. Use a separate athlete account.", 403);
  }
  const records = await prisma.personalRecord.findMany({
    where: { userId: me.userId },
    include: { exercise: true },
    orderBy: { achievedAt: "desc" },
  });
  return ok({ records });
});
