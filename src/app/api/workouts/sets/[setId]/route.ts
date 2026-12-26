import { ok, parseJson } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { setSchema } from "@/lib/validators";

export const PATCH = route<{ setId: string }>("workout:log_session", async ({ request, me, params: { setId } }) => {
  const existing = await prisma.sessionSet.findFirst({ where: { setId, session: { userId: me.userId } } });
  if (!existing) return problem("Workout set not found", 404);
  const input = await parseJson(request, setSchema.partial());
  const set = await prisma.sessionSet.update({
    where: { setId },
    data: input,
    include: { exercise: true },
  });
  return ok({ set });
});

export const DELETE = route<{ setId: string }>("workout:log_session", async ({ me, params: { setId } }) => {
  const existing = await prisma.sessionSet.findFirst({ where: { setId, session: { userId: me.userId } } });
  if (!existing) return problem("Workout set not found", 404);
  await prisma.sessionSet.delete({ where: { setId } });
  return ok({ deleted: true, setId });
});
