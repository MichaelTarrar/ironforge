import { ok, parseJson } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { route } from "@/lib/route";
import { targetSchema } from "@/lib/validators";

export const GET = route("nutrition:view_history", async ({ me }) => {
  const targets = await prisma.nutritionTarget.findMany({
    where: { userId: me.userId },
    orderBy: { effectiveDate: "desc" },
    take: 10,
  });
  return ok({ targets });
});

export const POST = route("nutrition:set_targets", async ({ request, me }) => {
  const parsed = await parseJson(request, targetSchema);
  const input = { ...parsed, effectiveDate: new Date(parsed.effectiveDate) };
  const target = await prisma.nutritionTarget.upsert({
    where: { userId_effectiveDate: { userId: me.userId, effectiveDate: input.effectiveDate } },
    update: input,
    create: { ...input, userId: me.userId },
  });
  return ok({ target }, 201);
});
