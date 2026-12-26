import { ok, parseJson } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { exerciseSchema } from "@/lib/validators";

export const GET = route<{ exerciseId: string }>("admin:view_all_users", async ({ params: { exerciseId } }) => {
  const exercise = await prisma.exercise.findUnique({ where: { exerciseId }, include: { creator: { select: { displayName: true, email: true } } } });
  if (!exercise) return problem("Exercise not found", 404);
  return ok({ exercise });
});

export const PATCH = route<{ exerciseId: string }>("admin:manage_food_db", async ({ request, params: { exerciseId } }) => {
  const input = await parseJson(request, exerciseSchema.partial());
  const exercise = await prisma.exercise.update({
    where: { exerciseId },
    data: { ...input, demoVideoUrl: input.demoVideoUrl || undefined },
  });
  return ok({ exercise });
});

export const DELETE = route<{ exerciseId: string }>("admin:manage_food_db", async ({ params: { exerciseId } }) => {
  await prisma.exercise.delete({ where: { exerciseId } });
  return ok({ deleted: true, exerciseId });
});
