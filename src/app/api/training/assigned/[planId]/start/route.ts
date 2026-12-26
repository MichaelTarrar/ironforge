import { ok } from "@/lib/api";
import { workoutPlanInclude } from "@/lib/assigned-workouts";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";

export const POST = route<{ planId: string }>(null, async ({ me, params: { planId } }) => {
  const plan = await prisma.coachWorkoutPlan.findFirst({
    where: { planId, clientUserId: me.userId },
    include: workoutPlanInclude,
  });
  if (!plan) return problem("Assigned workout not found", 404);
  if (["completed", "cancelled"].includes(plan.status)) {
    return problem(`This assigned workout is already ${plan.status}`, 422);
  }
  const session = await prisma.workoutSession.create({
    data: {
      userId: me.userId,
      title: plan.title,
      workoutType: plan.workoutType,
      workoutDate: new Date(new Date().toISOString().slice(0, 10)),
      sessionType: "assigned",
      status: "in_progress",
      notes: plan.notes,
    },
  });
  const completion = await prisma.assignedWorkoutCompletion.create({
    data: {
      planId,
      clientUserId: me.userId,
      workoutSessionId: session.sessionId,
      status: "in_progress",
      missingRequirements: ["Workout started. Submit logged details to validate completion."],
    },
  });
  const updatedPlan = await prisma.coachWorkoutPlan.update({
    where: { planId },
    data: { status: "in_progress" },
    include: workoutPlanInclude,
  });
  return ok({ plan: updatedPlan, session, completion }, 201);
});
