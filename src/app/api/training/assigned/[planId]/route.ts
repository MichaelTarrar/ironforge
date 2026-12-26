import { ok } from "@/lib/api";
import { workoutPlanInclude } from "@/lib/assigned-workouts";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";

export const GET = route<{ planId: string }>(null, async ({ me, params: { planId } }) => {
  const plan = await prisma.coachWorkoutPlan.findFirst({
    where: { planId, clientUserId: me.userId },
    include: workoutPlanInclude,
  });
  if (!plan) return problem("Assigned workout not found", 404);
  return ok({ plan });
});
