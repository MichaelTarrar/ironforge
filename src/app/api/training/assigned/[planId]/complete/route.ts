import { ok, parseJson } from "@/lib/api";
import { evaluateAssignedWorkoutCompletion, workoutPlanInclude } from "@/lib/assigned-workouts";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { assignedWorkoutCompleteSchema } from "@/lib/validators";

function startedAtFrom(workoutDate: string, startTime?: string | null) {
  const startedAt = new Date(workoutDate);
  if (startTime) {
    const [hours, minutes] = startTime.split(":").map(Number);
    if (Number.isFinite(hours)) startedAt.setHours(hours, Number.isFinite(minutes) ? minutes : 0, 0, 0);
  }
  return startedAt;
}

export const POST = route<{ planId: string }>(null, async ({ request, me, params: { planId } }) => {
  const plan = await prisma.coachWorkoutPlan.findFirst({
    where: { planId, clientUserId: me.userId },
    include: workoutPlanInclude,
  });
  if (!plan) return problem("Assigned workout not found", 404);
  if (plan.status === "cancelled") return problem("This assigned workout was cancelled", 422);

  const input = await parseJson(request, assignedWorkoutCompleteSchema);
  if (input.workoutType === "cardio" && !input.cardioDurationMinutes) {
    return problem("Duration in minutes is required for cardio sessions", 422);
  }

  const session = await prisma.$transaction(async (tx) => {
    const sessionData = {
      title: input.title,
      workoutType: input.workoutType,
      workoutDate: new Date(input.workoutDate),
      startTime: input.startTime,
      notes: input.notes,
      sessionType: "assigned",
      status: input.status,
      startedAt: startedAtFrom(input.workoutDate, input.startTime),
      completedAt: input.status === "completed" ? new Date() : null,
      cardioActivity: input.cardioActivity,
      cardioDurationMinutes: input.cardioDurationMinutes,
      cardioDistanceKm: input.cardioDistanceKm,
      cardioAverageHeartRate: input.cardioAverageHeartRate,
      cardioCaloriesBurned: input.cardioCaloriesBurned,
      cardioIntensity: input.cardioIntensity,
    };
    const existing = input.sessionId
      ? await tx.workoutSession.findFirst({ where: { sessionId: input.sessionId, userId: me.userId } })
      : null;
    const saved = existing
      ? await tx.workoutSession.update({ where: { sessionId: existing.sessionId }, data: sessionData })
      : await tx.workoutSession.create({ data: { ...sessionData, userId: me.userId } });
    await tx.sessionSet.deleteMany({ where: { sessionId: saved.sessionId } });
    if (input.sets.length) {
      await tx.sessionSet.createMany({
        data: input.sets.map((set) => ({
          sessionId: saved.sessionId,
          exerciseId: set.exerciseId,
          setNumber: set.setNumber,
          repsCompleted: set.repsCompleted,
          weightKg: set.weightKg,
          bodyweightKg: set.bodyweightKg,
          rirActual: set.rirActual,
          rpeActual: set.rpeActual,
          durationSeconds: set.durationSeconds,
          restTakenSeconds: set.restTakenSeconds,
          isWarmup: set.isWarmup ?? false,
          notes: set.notes,
        })),
      });
    }
    return tx.workoutSession.findUnique({
      where: { sessionId: saved.sessionId },
      include: { sets: { include: { exercise: true }, orderBy: { setNumber: "asc" } } },
    });
  });

  if (!session) return problem("Workout session could not be saved", 500);
  const result = evaluateAssignedWorkoutCompletion(plan, session);
  const existingCompletion = plan.completions[0];
  const completion = existingCompletion
    ? await prisma.assignedWorkoutCompletion.update({
      where: { completionId: existingCompletion.completionId },
      data: {
        workoutSessionId: session.sessionId,
        status: result.status,
        completionScore: result.completionScore,
        missingRequirements: result.missingRequirements,
        completedAt: result.status === "completed" ? new Date() : null,
      },
    })
    : await prisma.assignedWorkoutCompletion.create({
      data: {
      planId,
      clientUserId: me.userId,
      workoutSessionId: session.sessionId,
      status: result.status,
      completionScore: result.completionScore,
      missingRequirements: result.missingRequirements,
      completedAt: result.status === "completed" ? new Date() : null,
      },
    });
  const updatedPlan = await prisma.coachWorkoutPlan.update({
    where: { planId },
    data: {
      status: result.status,
      completedAt: result.status === "completed" ? new Date() : null,
    },
    include: workoutPlanInclude,
  });
  return ok({ plan: updatedPlan, session, completion, ...result });
});
