import { prisma } from "./prisma";
import { estimateOneRepMax } from "./prs";

export async function completeWorkoutAndRecommend(sessionId: string, userId: string, rpeOverall?: number, notes?: string) {
  const session = await prisma.workoutSession.findFirst({
    where: { sessionId, userId },
    include: {
      sets: { include: { exercise: true } },
      dayTemplate: { include: { templateExercises: true } },
    },
  });

  if (!session) return null;

  const completedAt = new Date();
  const durationSeconds = Math.max(60, Math.round((completedAt.getTime() - session.startedAt.getTime()) / 1000));
  await prisma.workoutSession.update({
    where: { sessionId },
    data: { status: "completed", completedAt, durationSeconds, rpeOverall, notes },
  });

  const setsByExercise = new Map<string, typeof session.sets>();
  for (const set of session.sets) {
    setsByExercise.set(set.exerciseId, [...(setsByExercise.get(set.exerciseId) ?? []), set]);
  }

  const createdAdjustments = [];
  for (const [exerciseId, sets] of setsByExercise) {
    const rirValues = sets.map((set) => set.rirActual).filter((value): value is number => value !== null);
    const avgRir = rirValues.length ? rirValues.reduce((sum, value) => sum + value, 0) / rirValues.length : 2;
    const target = session.dayTemplate?.templateExercises.find((item) => item.exerciseId === exerciseId)?.rirTarget ?? 2;
    const workingSets = sets.filter((set) => !set.isWarmup);
    const topSet = workingSets.sort((a, b) => estimateOneRepMax(b.weightKg, b.repsCompleted) - estimateOneRepMax(a.weightKg, a.repsCompleted))[0];

    if (topSet) {
      const estimate = estimateOneRepMax(topSet.weightKg, topSet.repsCompleted);
      await prisma.personalRecord.upsert({
        where: { userId_exerciseId_prType: { userId, exerciseId, prType: "estimated_1rm" } },
        update: topSet
          ? {
              value: { increment: 0 },
            }
          : {},
        create: { userId, exerciseId, prType: "estimated_1rm", value: estimate, setId: topSet.setId },
      });
      const current = await prisma.personalRecord.findUnique({
        where: { userId_exerciseId_prType: { userId, exerciseId, prType: "estimated_1rm" } },
      });
      if (current && estimate > current.value) {
        await prisma.personalRecord.update({
          where: { prId: current.prId },
          data: { value: estimate, setId: topSet.setId, achievedAt: new Date() },
        });
      }
    }

    const adjustmentType =
      avgRir < target - 1 ? "load_reduction" : avgRir > target + 1 ? "load_increase" : "maintain";
    const percent = adjustmentType === "load_increase" ? 2.5 : adjustmentType === "load_reduction" ? -2.5 : 0;
    const adjustment = await prisma.algorithmAdjustment.create({
      data: {
        userId,
        sessionId,
        exerciseId,
        adjustmentType,
        oldValue: { targetRir: target, averageRir: Number(avgRir.toFixed(1)) },
        newValue: { loadChangePercent: percent },
        reason:
          adjustmentType === "maintain"
            ? "RIR matched the target zone; hold load and execution standard."
            : `Average RIR ${avgRir.toFixed(1)} diverged from target ${target}.`,
      },
    });
    createdAdjustments.push(adjustment);

    const activeMeso = await prisma.userMesocycle.findFirst({ where: { userId, status: "active" } });
    if (activeMeso) {
      const muscleGroup = sets[0]?.exercise.primaryMuscle ?? "general";
      await prisma.muscleGroupVolume.upsert({
        where: {
          userId_userMesoId_muscleGroup_weekNumber: {
            userId,
            userMesoId: activeMeso.userMesoId,
            muscleGroup,
            weekNumber: activeMeso.currentWeek,
          },
        },
        update: {
          completedSets: { increment: workingSets.length },
          avgRir: Number(avgRir.toFixed(1)),
          stimulusScore: Number((workingSets.length * (5 - Math.min(avgRir, 5))).toFixed(1)),
          recommendedSetsNextWeek: workingSets.length + (avgRir > target + 1 ? 1 : avgRir < target - 1 ? -1 : 0),
        },
        create: {
          userId,
          userMesoId: activeMeso.userMesoId,
          muscleGroup,
          weekNumber: activeMeso.currentWeek,
          plannedSets: workingSets.length,
          completedSets: workingSets.length,
          avgRir: Number(avgRir.toFixed(1)),
          stimulusScore: Number((workingSets.length * (5 - Math.min(avgRir, 5))).toFixed(1)),
          recommendedSetsNextWeek: workingSets.length + (avgRir > target + 1 ? 1 : avgRir < target - 1 ? -1 : 0),
        },
      });
    }
  }

  return { sessionId, adjustments: createdAdjustments };
}
