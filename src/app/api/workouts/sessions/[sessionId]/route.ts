import { ok, parseJson } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { workoutSessionUpdateSchema } from "@/lib/validators";

function sessionStartedAt(workoutDate: Date | string | null | undefined, startTime: string | null | undefined, fallback: Date) {
  if (!workoutDate && !startTime) return undefined;
  const startedAt = workoutDate ? new Date(workoutDate) : new Date(fallback);
  if (startTime) {
    const [hours, minutes] = startTime.split(":").map(Number);
    if (Number.isFinite(hours)) startedAt.setHours(hours, Number.isFinite(minutes) ? minutes : 0, 0, 0);
  }
  return startedAt;
}

export const GET = route<{ sessionId: string }>("workout:log_session", async ({ me, params: { sessionId } }) => {
  const session = await prisma.workoutSession.findFirst({
    where: { sessionId, userId: me.userId },
    include: {
      sets: { include: { exercise: true }, orderBy: [{ loggedAt: "asc" }, { setNumber: "asc" }] },
      template: true,
      dayTemplate: true,
      adjustments: { include: { exercise: true }, orderBy: { appliedAt: "desc" } },
    },
  });
  if (!session) return problem("Workout session not found", 404);
  const records = await prisma.personalRecord.findMany({
    where: { userId: me.userId, setId: { in: session.sets.map((set) => set.setId) } },
    include: { exercise: true },
    orderBy: { achievedAt: "desc" },
  });
  return ok({ session, records });
});

export const PATCH = route<{ sessionId: string }>("workout:log_session", async ({ request, me, params: { sessionId } }) => {
  const existing = await prisma.workoutSession.findFirst({ where: { sessionId, userId: me.userId } });
  if (!existing) return problem("Workout session not found", 404);
  const input = await parseJson(request, workoutSessionUpdateSchema);
  const workoutDate = input.workoutDate ? new Date(input.workoutDate) : existing.workoutDate;
  const startTime = input.startTime ?? existing.startTime;
  const session = await prisma.workoutSession.update({
    where: { sessionId },
    data: {
      title: input.title,
      workoutType: input.workoutType,
      workoutDate: input.workoutDate ? new Date(input.workoutDate) : undefined,
      startTime: input.startTime,
      notes: input.notes,
      status: input.status,
      completedAt: input.status === "completed" ? new Date() : input.status === "in_progress" ? null : undefined,
      rpeOverall: input.rpeOverall,
      durationSeconds: input.durationSeconds,
      startedAt: sessionStartedAt(workoutDate, startTime, existing.startedAt),
      cardioActivity: input.cardioActivity,
      cardioDurationMinutes: input.cardioDurationMinutes,
      cardioDistanceKm: input.cardioDistanceKm,
      cardioAverageHeartRate: input.cardioAverageHeartRate,
      cardioCaloriesBurned: input.cardioCaloriesBurned,
      cardioIntensity: input.cardioIntensity,
    },
    include: { sets: { include: { exercise: true } } },
  });
  return ok({ session });
});

export const DELETE = route<{ sessionId: string }>("workout:log_session", async ({ me, params: { sessionId } }) => {
  const existing = await prisma.workoutSession.findFirst({ where: { sessionId, userId: me.userId } });
  if (!existing) return problem("Workout session not found", 404);
  await prisma.workoutSession.delete({ where: { sessionId } });
  return ok({ deleted: true, sessionId });
});
