import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { standaloneWorkoutSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  try {
    const auth = await guard(request, "workout:log_session");
    if ("error" in auth) return auth.error;
    const input = await parseJson(request, standaloneWorkoutSchema);
    if (input.workoutType === "cardio" && !input.cardioDurationMinutes) {
      return NextResponse.json({ error: "Duration in minutes is required for cardio sessions" }, { status: 422 });
    }
    if (["strength", "hypertrophy"].includes(input.workoutType) && input.sets.length === 0) {
      return NextResponse.json({ error: "Add at least one labeled exercise set for strength or hypertrophy workouts" }, { status: 422 });
    }
    const startedAt = new Date(input.workoutDate);
    if (input.startTime) {
      const [hours, minutes] = input.startTime.split(":").map(Number);
      if (Number.isFinite(hours)) startedAt.setHours(hours, Number.isFinite(minutes) ? minutes : 0, 0, 0);
    }
    const session = await prisma.workoutSession.create({
      data: {
        userId: auth.user.userId,
        title: input.title,
        workoutType: input.workoutType,
        workoutDate: new Date(input.workoutDate),
        startTime: input.startTime,
        notes: input.notes,
        sessionType: "standalone",
        status: input.status,
        startedAt,
        completedAt: input.status === "completed" ? new Date() : null,
        cardioActivity: input.cardioActivity,
        cardioDurationMinutes: input.cardioDurationMinutes,
        cardioDistanceKm: input.cardioDistanceKm,
        cardioAverageHeartRate: input.cardioAverageHeartRate,
        cardioCaloriesBurned: input.cardioCaloriesBurned,
        cardioIntensity: input.cardioIntensity,
        sets: {
          create: input.sets.map((set) => ({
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
        },
      },
      include: { sets: { include: { exercise: true } } },
    });
    return ok({ session }, 201);
  } catch (error) {
    return fail(error);
  }
}
