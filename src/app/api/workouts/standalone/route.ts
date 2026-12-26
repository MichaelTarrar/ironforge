import { ok, parseJson } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { standaloneWorkoutSchema } from "@/lib/validators";

export const POST = route("workout:log_session", async ({ request, me }) => {
  const input = await parseJson(request, standaloneWorkoutSchema);
  if (input.workoutType === "cardio" && !input.cardioDurationMinutes) {
    return problem("Duration in minutes is required for cardio sessions", 422);
  }
  if (["strength", "hypertrophy"].includes(input.workoutType) && input.sets.length === 0) {
    return problem("Add at least one labeled exercise set for strength or hypertrophy workouts", 422);
  }
  const startedAt = new Date(input.workoutDate);
  if (input.startTime) {
    const [hours, minutes] = input.startTime.split(":").map(Number);
    if (Number.isFinite(hours)) startedAt.setHours(hours, Number.isFinite(minutes) ? minutes : 0, 0, 0);
  }
  const session = await prisma.workoutSession.create({
    data: {
      userId: me.userId,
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
});
