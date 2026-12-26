import { ok, parseJson } from "@/lib/api";
import { startSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { route } from "@/lib/route";
import { athleticProfileOnboardingSchema } from "@/lib/validators";

export const POST = route(null, async ({ request, me }) => {
  const input = await parseJson(request, athleticProfileOnboardingSchema);
  const today = new Date(new Date().toISOString().slice(0, 10));
  const athlete = {
    trainingAgeYears: input.trainingAgeYears,
    primaryGoal: input.primaryGoal,
    experienceLevel: input.experienceLevel,
    injuryNotes: input.injuryNotes,
    availableDaysPerWeek: input.availableDaysPerWeek,
    availableEquipment: input.availableEquipment,
  };
  const profile = await prisma.user.update({
    where: { userId: me.userId },
    data: {
      heightCm: input.heightCm,
      biologicalSex: input.biologicalSex,
      onboardingCompleted: true,
      athleteProfile: {
        upsert: {
          create: athlete,
          update: athlete,
        },
      },
      bodyMetrics: {
        upsert: {
          where: { userId_recordedAt: { userId: me.userId, recordedAt: today } },
          create: {
            recordedAt: today,
            weightKg: input.currentWeightKg,
            bodyFatPct: input.bodyFatPct,
            waistCm: input.waistCm,
            notes: input.notes,
            source: "onboarding",
          },
          update: {
            weightKg: input.currentWeightKg,
            bodyFatPct: input.bodyFatPct,
            waistCm: input.waistCm,
            notes: input.notes,
            source: "onboarding",
          },
        },
      },
    },
    select: {
      userId: true,
      email: true,
      username: true,
      displayName: true,
      subscriptionStatus: true,
      onboardingCompleted: true,
      heightCm: true,
      biologicalSex: true,
      athleteProfile: true,
      bodyMetrics: { orderBy: { recordedAt: "desc" }, take: 1 },
    },
  });
  return ok({ profile, ...(await startSession(me.userId)) });
});
