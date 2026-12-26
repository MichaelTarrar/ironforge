import { subDays } from "date-fns";
import { ok } from "@/lib/api";
import { canView } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";

function weekKey(date: Date) {
  const copy = new Date(date);
  const day = copy.getDay();
  copy.setDate(copy.getDate() - day);
  return copy.toISOString().slice(0, 10);
}

function addNumber(value: unknown) {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
}

export const GET = route(null, async ({ request, me }) => {
  const clientUserId = request.nextUrl.searchParams.get("clientUserId");
  const rangeDays = Math.max(7, Math.min(365, Number(request.nextUrl.searchParams.get("days") ?? 90)));
  const since = subDays(new Date(), rangeDays);
  const sinceDate = new Date(since.toISOString().slice(0, 10));

  let userFilter: string | undefined = me.userId;
  if (me.roles.includes("admin") && !clientUserId) userFilter = undefined;
  if (me.roles.includes("coach")) {
    if (!clientUserId) return problem("Coach analytics require a clientUserId", 422);
    const allowed = await canView(me.userId, clientUserId, "workouts");
    if (!allowed) return problem("Active coach-client workout consent is required", 403);
    userFilter = clientUserId;
  }
  if (!me.roles.includes("admin") && !me.roles.includes("coach") && clientUserId && clientUserId !== me.userId) {
    return problem("Forbidden", 403);
  }

  const sessions = await prisma.workoutSession.findMany({
    where: {
      ...(userFilter ? { userId: userFilter } : {}),
      OR: [
        { startedAt: { gte: since } },
        { completedAt: { gte: since } },
        { workoutDate: { gte: sinceDate } },
      ],
      status: { in: ["completed", "in_progress"] },
    },
    include: { sets: { include: { exercise: true } } },
    orderBy: { startedAt: "asc" },
  });

  const weekly = new Map<string, any>();
  const muscle = new Map<string, { muscleGroup: string; totalVolumeKg: number; totalSets: number; totalReps: number }>();

  for (const session of sessions) {
    const eventDate = session.workoutDate ?? session.completedAt ?? session.startedAt;
    const key = weekKey(eventDate);
    const bucket = weekly.get(key) ?? {
      week: key,
      label: new Date(key).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      totalVolumeKg: 0,
      totalSets: 0,
      totalReps: 0,
      bodyweightReps: 0,
      cardioDurationMinutes: 0,
      cardioDistanceKm: 0,
    };
    bucket.cardioDurationMinutes += addNumber(session.cardioDurationMinutes);
    bucket.cardioDistanceKm += addNumber(session.cardioDistanceKm);
    for (const set of session.sets) {
      if (set.isWarmup) continue;
      const reps = addNumber(set.repsCompleted);
      const load = addNumber(set.weightKg) || addNumber(set.bodyweightKg);
      const volume = reps * load;
      bucket.totalSets += 1;
      bucket.totalReps += reps;
      bucket.totalVolumeKg += volume;
      if (!load) bucket.bodyweightReps += reps;

      const muscleGroup = set.exercise.primaryMuscle || "Unassigned";
      const current = muscle.get(muscleGroup) ?? { muscleGroup, totalVolumeKg: 0, totalSets: 0, totalReps: 0 };
      current.totalVolumeKg += volume;
      current.totalSets += 1;
      current.totalReps += reps;
      muscle.set(muscleGroup, current);
    }
    weekly.set(key, bucket);
  }

  const weeklyVolume = [...weekly.values()].map((row) => ({
    ...row,
    totalVolumeKg: Math.round(row.totalVolumeKg),
    cardioDistanceKm: Number(row.cardioDistanceKm.toFixed(2)),
  }));
  const totals = weeklyVolume.reduce(
    (sum, row) => ({
      totalVolumeKg: sum.totalVolumeKg + row.totalVolumeKg,
      totalSets: sum.totalSets + row.totalSets,
      totalReps: sum.totalReps + row.totalReps,
      cardioDurationMinutes: sum.cardioDurationMinutes + row.cardioDurationMinutes,
      cardioDistanceKm: sum.cardioDistanceKm + row.cardioDistanceKm,
    }),
    { totalVolumeKg: 0, totalSets: 0, totalReps: 0, cardioDurationMinutes: 0, cardioDistanceKm: 0 },
  );

  return ok({
    weeklyVolume,
    muscleGroupBreakdown: [...muscle.values()].map((row) => ({ ...row, totalVolumeKg: Math.round(row.totalVolumeKg) })),
    totals: { ...totals, cardioDistanceKm: Number(totals.cardioDistanceKm.toFixed(2)) },
    empty: sessions.length === 0,
  });
});
