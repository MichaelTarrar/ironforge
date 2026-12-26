import { ok } from "@/lib/api";
import { ensureCoachWorkoutAccess, workoutPlanInclude } from "@/lib/assigned-workouts";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";

export const GET = route<{ clientUserId: string }>("coach:view_client_logs", async ({ me, params: { clientUserId } }) => {
  const relationship = await ensureCoachWorkoutAccess(me.userId, clientUserId);
  if (!relationship) return problem("Active coach-client workout consent is required", 403);
  const plans = await prisma.coachWorkoutPlan.findMany({
    where: { coachUserId: me.userId, clientUserId },
    include: workoutPlanInclude,
    orderBy: [{ status: "asc" }, { dueDate: "asc" }, { createdAt: "desc" }],
  });
  return ok({ plans });
});
