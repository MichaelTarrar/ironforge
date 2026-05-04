import type { NextRequest } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { authenticate } from "@/lib/permissions";
import { profileSchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const auth = await authenticate(request);
  if ("error" in auth) return auth.error;
  const profile = await prisma.user.findUnique({
    where: { userId: auth.user.userId },
    select: {
      userId: true,
      email: true,
      username: true,
      displayName: true,
      dateOfBirth: true,
      biologicalSex: true,
      heightCm: true,
      unitsPreference: true,
      timezone: true,
      subscriptionStatus: true,
      subscriptionExpiresAt: true,
      onboardingCompleted: true,
      athleteProfile: true,
      subscriptions: {
        where: { status: "active" },
        include: { plan: true },
        orderBy: { startedAt: "desc" },
        take: 1,
      },
    },
  });
  return ok({ profile });
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await authenticate(request);
    if ("error" in auth) return auth.error;
    const input = await parseJson(request, profileSchema);
    const user = await prisma.user.update({
      where: { userId: auth.user.userId },
      data: {
        displayName: input.displayName,
        dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : undefined,
        biologicalSex: input.biologicalSex,
        heightCm: input.heightCm,
        unitsPreference: input.unitsPreference,
        timezone: input.timezone,
        onboardingCompleted: input.onboardingCompleted ?? true,
        athleteProfile: {
          upsert: {
            create: {
              trainingAgeYears: input.trainingAgeYears ?? 0,
              primaryGoal: input.primaryGoal ?? "hypertrophy",
              experienceLevel: input.experienceLevel ?? "beginner",
              injuryNotes: input.injuryNotes,
              availableDaysPerWeek: input.availableDaysPerWeek ?? 4,
              availableEquipment: input.availableEquipment ?? [],
            },
            update: {
              trainingAgeYears: input.trainingAgeYears,
              primaryGoal: input.primaryGoal,
              experienceLevel: input.experienceLevel,
              injuryNotes: input.injuryNotes,
              availableDaysPerWeek: input.availableDaysPerWeek,
              availableEquipment: input.availableEquipment,
            },
          },
        },
      },
      select: {
        userId: true,
        email: true,
        username: true,
        displayName: true,
        dateOfBirth: true,
        biologicalSex: true,
        heightCm: true,
        unitsPreference: true,
        timezone: true,
        subscriptionStatus: true,
        subscriptionExpiresAt: true,
        onboardingCompleted: true,
        athleteProfile: true,
        subscriptions: {
          where: { status: "active" },
          include: { plan: true },
          orderBy: { startedAt: "desc" },
          take: 1,
        },
      },
    });
    return ok({ profile: user });
  } catch (error) {
    return fail(error);
  }
}
