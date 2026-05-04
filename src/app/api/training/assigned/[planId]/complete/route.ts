import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok } from "@/lib/api";
import { evaluateAssignedWorkoutCompletion, workoutPlanInclude } from "@/lib/assigned-workouts";
import { authenticate } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { assignedWorkoutCompleteSchema } from "@/lib/validators";

function startedAtFrom(workoutDate: string, startTime?: string | null) {
  const startedAt = new Date(workoutDate);
  if (startTime) {
    const [hours, minutes] = startTime.split(":").map(Number);
    if (Number.isFinite(hours)) startedAt.setHours(hours, Number.isFinite(minutes) ? minutes : 0, 0, 0);
  }
  return startedAt;
}

export async function POST(request: NextRequest, context: { params: Promise<{ planId: string }> }) {
  try {
    const auth = await authenticate(request);
    if ("error" in auth) return auth.error;
    const { planId } = await context.params;
    const plan = await prisma.coachWorkoutPlan.findFirst({
      where: { planId, clientUserId: auth.user.userId },
      include: workoutPlanInclude,
    });
    if (!plan) return NextResponse.json({ error: "Assigned workout not found" }, { status: 404 });
    if (plan.status === "cancelled") return NextResponse.json({ error: "This assigned workout was cancelled" }, { status: 422 });

    const input = assignedWorkoutCompleteSchema.parse(await request.json().catch(() => ({})));
    if (input.workoutType === "cardio" && !input.cardioDurationMinutes) {
      return NextResponse.json({ error: "Duration in minutes is required for cardio sessions" }, { status: 422 });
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
        ? await tx.workoutSession.findFirst({ where: { sessionId: input.sessionId, userId: auth.user.userId } })
        : null;
      const saved = existing
        ? await tx.workoutSession.update({ where: { sessionId: existing.sessionId }, data: sessionData })
        : await tx.workoutSession.create({ data: { ...sessionData, userId: auth.user.userId } });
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

    if (!session) return NextResponse.json({ error: "Workout session could not be saved" }, { status: 500 });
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
        clientUserId: auth.user.userId,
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
  } catch (error) {
    return fail(error);
  }
}
