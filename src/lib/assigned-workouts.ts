import { prisma } from "@/lib/prisma";

export const workoutPlanInclude = {
  client: { select: { userId: true, displayName: true, username: true, email: true, subscriptionStatus: true } },
  coach: { select: { userId: true, displayName: true, username: true, email: true } },
  exercises: { include: { exercise: true }, orderBy: { itemId: "asc" as const } },
  cardioItems: { orderBy: { cardioId: "asc" as const } },
  completions: {
    include: { workoutSession: { include: { sets: { include: { exercise: true }, orderBy: { setNumber: "asc" as const } } } } },
    orderBy: { createdAt: "desc" as const },
  },
};

type SetLike = {
  exerciseId?: string | null;
  repsCompleted?: number | null;
  weightKg?: number | null;
  bodyweightKg?: number | null;
  isWarmup?: boolean | null;
  exercise?: { name?: string | null } | null;
};

type SessionLike = {
  workoutType?: string | null;
  cardioActivity?: string | null;
  cardioDurationMinutes?: number | null;
  cardioDistanceKm?: number | null;
  cardioCaloriesBurned?: number | null;
  cardioAverageHeartRate?: number | null;
  sets?: SetLike[];
};

function sameText(left?: string | null, right?: string | null) {
  return Boolean(left && right && left.trim().toLowerCase() === right.trim().toLowerCase());
}

function requiredReps(item: { repsTarget?: number | null; repsMin?: number | null }) {
  return item.repsTarget ?? item.repsMin ?? 1;
}

function matchingSets(item: any, sets: SetLike[]) {
  return sets.filter((set) => {
    if (!item.warmupAllowed && set.isWarmup) return false;
    const exerciseMatches =
      (item.exerciseId && set.exerciseId === item.exerciseId) ||
      sameText(set.exercise?.name, item.exerciseName);
    if (!exerciseMatches) return false;
    if ((set.repsCompleted ?? 0) < requiredReps(item)) return false;
    if (item.weightTargetKg != null && (set.weightKg ?? set.bodyweightKg ?? 0) < item.weightTargetKg) return false;
    return true;
  });
}

export function evaluateAssignedWorkoutCompletion(plan: any, session: SessionLike) {
  const missing: string[] = [];
  const totalRequirements = Math.max(1, (plan.exercises?.length ?? 0) + (plan.cardioItems?.length ?? 0));
  let satisfied = 0;

  for (const item of plan.exercises ?? []) {
    const matches = matchingSets(item, session.sets ?? []);
    const required = Math.max(1, item.setsRequired ?? 1);
    if (matches.length >= required) {
      satisfied += 1;
    } else {
      missing.push(`${item.exerciseName}: ${Math.max(0, required - matches.length)} more set(s) with at least ${requiredReps(item)} reps`);
    }
  }

  for (const cardio of plan.cardioItems ?? []) {
    const durationOk = (session.cardioDurationMinutes ?? 0) >= cardio.durationTargetMinutes;
    const distanceOk = cardio.distanceTargetKm == null || (session.cardioDistanceKm ?? 0) >= cardio.distanceTargetKm;
    const caloriesOk = cardio.caloriesBurnedTarget == null || (session.cardioCaloriesBurned ?? 0) >= cardio.caloriesBurnedTarget;
    if (durationOk && distanceOk && caloriesOk) {
      satisfied += 1;
    } else {
      if (!durationOk) missing.push(`${cardio.activityType}: ${Math.max(0, cardio.durationTargetMinutes - (session.cardioDurationMinutes ?? 0))} more minute(s)`);
      if (!distanceOk) missing.push(`${cardio.activityType}: ${Math.max(0, cardio.distanceTargetKm - (session.cardioDistanceKm ?? 0)).toFixed(1)} more km`);
      if (!caloriesOk) missing.push(`${cardio.activityType}: ${Math.max(0, cardio.caloriesBurnedTarget - (session.cardioCaloriesBurned ?? 0)).toFixed(0)} more calories`);
    }
  }

  const score = Math.round((satisfied / totalRequirements) * 100);
  const rule = plan.completionRule ?? "minimum_sets";
  const complete =
    rule === "manual_review"
      ? false
      : rule === "minimum_duration"
        ? (plan.cardioItems ?? []).every((item: any) => (session.cardioDurationMinutes ?? 0) >= item.durationTargetMinutes)
        : rule === "minimum_distance"
          ? (plan.cardioItems ?? []).every((item: any) => item.distanceTargetKm == null || (session.cardioDistanceKm ?? 0) >= item.distanceTargetKm)
          : missing.length === 0;

  if (rule === "manual_review") missing.push("Coach manual review is required before this assignment can be completed.");

  return {
    status: complete ? "completed" : "in_progress",
    completionScore: complete ? 100 : score,
    missingRequirements: missing,
    message: complete ? "Assigned workout completed." : `Workout saved, but ${missing[0] ?? "requirements are still incomplete"}.`,
  };
}

export async function ensureCoachWorkoutAccess(coachUserId: string, clientUserId: string) {
  return prisma.coachClientRelationship.findFirst({
    where: {
      coachUserId,
      clientUserId,
      status: "active",
      clientConsent: true,
      accessWorkouts: true,
    },
  });
}

export function planCreateData(input: any, coachUserId: string) {
  return {
    coachUserId,
    clientUserId: input.clientUserId,
    title: input.title,
    description: input.description,
    assignedDate: new Date(input.assignedDate),
    dueDate: input.dueDate ? new Date(input.dueDate) : null,
    workoutType: input.workoutType,
    completionRule: input.completionRule,
    status: input.status ?? "assigned",
    notes: input.notes,
    exercises: {
      create: (input.exercises ?? []).map((item: any) => ({
        exerciseId: item.exerciseId || null,
        exerciseName: item.exerciseName,
        setsRequired: item.setsRequired,
        repsMin: item.repsMin,
        repsMax: item.repsMax,
        repsTarget: item.repsTarget,
        weightTargetKg: item.weightTargetKg,
        rirTarget: item.rirTarget,
        rpeTarget: item.rpeTarget,
        restSecondsTarget: item.restSecondsTarget,
        warmupAllowed: item.warmupAllowed,
        notes: item.notes,
      })),
    },
    cardioItems: {
      create: (input.cardioItems ?? []).map((item: any) => ({
        activityType: item.activityType,
        durationTargetMinutes: item.durationTargetMinutes,
        distanceTargetKm: item.distanceTargetKm,
        intensityTarget: item.intensityTarget,
        caloriesBurnedTarget: item.caloriesBurnedTarget,
        averageHeartRateTarget: item.averageHeartRateTarget,
        setsOrRoundsTarget: item.setsOrRoundsTarget,
        notes: item.notes,
      })),
    },
  };
}
