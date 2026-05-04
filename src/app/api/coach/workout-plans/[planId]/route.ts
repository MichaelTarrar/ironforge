import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok } from "@/lib/api";
import { ensureCoachWorkoutAccess, planCreateData, workoutPlanInclude } from "@/lib/assigned-workouts";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { coachWorkoutPlanUpdateSchema } from "@/lib/validators";

async function findOwnedPlan(coachUserId: string, planId: string) {
  return prisma.coachWorkoutPlan.findFirst({
    where: { planId, coachUserId },
    include: workoutPlanInclude,
  });
}

export async function GET(request: NextRequest, context: { params: Promise<{ planId: string }> }) {
  const auth = await guard(request, "coach:assign_programs");
  if ("error" in auth) return auth.error;
  const { planId } = await context.params;
  const plan = await findOwnedPlan(auth.user.userId, planId);
  if (!plan) return NextResponse.json({ error: "Workout plan not found" }, { status: 404 });
  return ok({ plan });
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ planId: string }> }) {
  try {
    const auth = await guard(request, "coach:assign_programs");
    if ("error" in auth) return auth.error;
    const { planId } = await context.params;
    const existing = await findOwnedPlan(auth.user.userId, planId);
    if (!existing) return NextResponse.json({ error: "Workout plan not found" }, { status: 404 });
    const input = coachWorkoutPlanUpdateSchema.parse(await request.json().catch(() => ({})));
    const clientUserId = input.clientUserId ?? existing.clientUserId;
    const relationship = await ensureCoachWorkoutAccess(auth.user.userId, clientUserId);
    if (!relationship) return NextResponse.json({ error: "Active coach-client workout consent is required" }, { status: 403 });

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
          ...(input.exercises ? { exercises: (planCreateData({ ...input, exercises: input.exercises, cardioItems: [] }, auth.user.userId) as any).exercises } : {}),
          ...(input.cardioItems ? { cardioItems: (planCreateData({ ...input, exercises: [], cardioItems: input.cardioItems }, auth.user.userId) as any).cardioItems } : {}),
        },
      });
      return tx.coachWorkoutPlan.findUnique({ where: { planId }, include: workoutPlanInclude });
    });
    return ok({ plan });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ planId: string }> }) {
  try {
    const auth = await guard(request, "coach:assign_programs");
    if ("error" in auth) return auth.error;
    const { planId } = await context.params;
    const existing = await findOwnedPlan(auth.user.userId, planId);
    if (!existing) return NextResponse.json({ error: "Workout plan not found" }, { status: 404 });
    const plan = await prisma.coachWorkoutPlan.update({
      where: { planId },
      data: { status: "cancelled" },
      include: workoutPlanInclude,
    });
    return ok({ plan, cancelled: true });
  } catch (error) {
    return fail(error);
  }
}
