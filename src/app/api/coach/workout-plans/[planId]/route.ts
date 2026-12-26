import { ok, parseJson } from "@/lib/api";
import { ensureCoachWorkoutAccess, planCreateData, workoutPlanInclude } from "@/lib/assigned-workouts";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { coachWorkoutPlanUpdateSchema } from "@/lib/validators";

async function findOwnedPlan(coachUserId: string, planId: string) {
  return prisma.coachWorkoutPlan.findFirst({
    where: { planId, coachUserId },
    include: workoutPlanInclude,
  });
}

export const GET = route<{ planId: string }>("coach:assign_programs", async ({ me, params: { planId } }) => {
  const plan = await findOwnedPlan(me.userId, planId);
  if (!plan) return problem("Workout plan not found", 404);
  return ok({ plan });
});

export const PATCH = route<{ planId: string }>("coach:assign_programs", async ({ request, me, params: { planId } }) => {
  const existing = await findOwnedPlan(me.userId, planId);
  if (!existing) return problem("Workout plan not found", 404);
  const input = await parseJson(request, coachWorkoutPlanUpdateSchema);
  const clientUserId = input.clientUserId ?? existing.clientUserId;
  const relationship = await ensureCoachWorkoutAccess(me.userId, clientUserId);
  if (!relationship) return problem("Active coach-client workout consent is required", 403);

  const plan = await prisma.$transaction(async (tx) => {
    if (input.exercises) await tx.coachWorkoutPlanExercise.deleteMany({ where: { planId } });
    if (input.cardioItems) await tx.coachWorkoutPlanCardio.deleteMany({ where: { planId } });
    await tx.coachWorkoutPlan.update({
      where: { planId },
      data: {
        clientUserId,
        title: input.title,
        description: input.description,
        assignedDate: input.assignedDate ? new Date(input.assignedDate) : undefined,
        dueDate: input.dueDate ? new Date(input.dueDate) : input.dueDate === null ? null : undefined,
        workoutType: input.workoutType,
        completionRule: input.completionRule,
        status: input.status,
        notes: input.notes,
        completedAt: input.status === "completed" ? new Date() : input.status ? null : undefined,
        ...(input.exercises ? { exercises: (planCreateData({ ...input, exercises: input.exercises, cardioItems: [] }, me.userId) as any).exercises } : {}),
        ...(input.cardioItems ? { cardioItems: (planCreateData({ ...input, exercises: [], cardioItems: input.cardioItems }, me.userId) as any).cardioItems } : {}),
      },
    });
    return tx.coachWorkoutPlan.findUnique({ where: { planId }, include: workoutPlanInclude });
  });
  return ok({ plan });
});

export const DELETE = route<{ planId: string }>("coach:assign_programs", async ({ me, params: { planId } }) => {
  const existing = await findOwnedPlan(me.userId, planId);
  if (!existing) return problem("Workout plan not found", 404);
  const plan = await prisma.coachWorkoutPlan.update({
    where: { planId },
    data: { status: "cancelled" },
    include: workoutPlanInclude,
  });
  return ok({ plan, cancelled: true });
});
