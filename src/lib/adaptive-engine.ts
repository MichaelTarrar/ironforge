import { prisma } from "./prisma";
import { recommendLoad } from "./progression";
import { estimateOneRepMax } from "./prs";

const round = (value: number) => Number(value.toFixed(1));
const reasons = { maintain: () => "You landed on the target effort. Keep this weight.", load_increase: (left: number, target: number) => `You had ${round(left)} reps left against a target of ${target}. Add weight next time.`, load_reduction: (left: number, target: number) => `You had ${round(left)} reps left against a target of ${target}. Take some weight off next time.` };

/** Finishes a workout, then updates records, next weights and weekly muscle volume for each exercise. */
export async function completeWorkoutAndRecommend(sessionId: string, userId: string, rpeOverall?: number, notes?: string) {
  const session = await prisma.workoutSession.findFirst({
    where: { sessionId, userId },
    include: { sets: { include: { exercise: true } }, dayTemplate: { include: { templateExercises: true } } },
  });
  if (!session) return null;

  const completedAt = new Date();
  const durationSeconds = Math.max(60, Math.round((completedAt.getTime() - session.startedAt.getTime()) / 1000));
  await prisma.workoutSession.update({ where: { sessionId }, data: { status: "completed", completedAt, durationSeconds, rpeOverall, notes } });

  const program = await prisma.userMesocycle.findFirst({ where: { userId, status: "active" } });
  const adjustments = [];

  for (const exerciseId of new Set(session.sets.map((set) => set.exerciseId))) {
    const sets = session.sets.filter((set) => set.exerciseId === exerciseId);
    const working = sets.filter((set) => !set.isWarmup);
    const logged = sets.flatMap((set) => set.rirActual ?? []);
    const averageRir = logged.length ? logged.reduce((sum, value) => sum + value, 0) / logged.length : 2;
    const targetRir = session.dayTemplate?.templateExercises.find((item) => item.exerciseId === exerciseId)?.rirTarget ?? 2;
    const change = recommendLoad(averageRir, targetRir);

    await saveRecord(userId, exerciseId, working);
    adjustments.push(await prisma.algorithmAdjustment.create({
      data: {
        userId,
        sessionId,
        exerciseId,
        adjustmentType: change.type,
        oldValue: { targetRir, averageRir: round(averageRir) },
        newValue: { loadChangePercent: change.percent },
        reason: reasons[change.type](averageRir, targetRir),
      },
    }));

    if (program) {
      const key = { userId, userMesoId: program.userMesoId, muscleGroup: sets[0].exercise.primaryMuscle, weekNumber: program.currentWeek };
      const result = {
        avgRir: round(averageRir),
        stimulusScore: round(working.length * (5 - Math.min(averageRir, 5))),
        recommendedSetsNextWeek: working.length + change.setChange,
      };
      await prisma.muscleGroupVolume.upsert({
        where: { userId_userMesoId_muscleGroup_weekNumber: key },
        update: { ...result, completedSets: { increment: working.length } },
        create: { ...key, ...result, plannedSets: working.length, completedSets: working.length },
      });
    }
  }

  return { sessionId, adjustments };
}

/** Keeps the best estimated one-rep max for an exercise. */
async function saveRecord(userId: string, exerciseId: string, sets: Array<{ setId: string; weightKg: number; repsCompleted: number }>) {
  const best = sets.map((set) => ({ setId: set.setId, value: estimateOneRepMax(set.weightKg, set.repsCompleted) })).sort((a, b) => b.value - a.value)[0];
  if (!best) return;
  const key = { userId, exerciseId, prType: "estimated_1rm" };
  const current = await prisma.personalRecord.findUnique({ where: { userId_exerciseId_prType: key } });
  if (!current) await prisma.personalRecord.create({ data: { ...key, ...best } });
  else if (best.value > current.value) await prisma.personalRecord.update({ where: { prId: current.prId }, data: { ...best, achievedAt: new Date() } });
}
