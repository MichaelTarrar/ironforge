import type { NextRequest } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { issueToken, setAuthCookie } from "@/lib/auth";
import { authenticate, resolveUserPermissions } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { athleticProfileOnboardingSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  try {
    const auth = await authenticate(request);
    if ("error" in auth) return auth.error;
    const input = await parseJson(request, athleticProfileOnboardingSchema);
    const today = new Date(new Date().toISOString().slice(0, 10));
    const profile = await prisma.user.update({
      where: { userId: auth.user.userId },
      data: {
        heightCm: input.heightCm,
        biologicalSex: input.biologicalSex,
        onboardingCompleted: true,
        athleteProfile: {
          upsert: {
            create: {
              trainingAgeYears: input.trainingAgeYears,
              primaryGoal: input.primaryGoal,
              experienceLevel: input.experienceLevel,
              injuryNotes: input.injuryNotes,
              availableDaysPerWeek: input.availableDaysPerWeek,
              availableEquipment: input.availableEquipment,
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
        bodyMetrics: {
          upsert: {
            where: { userId_recordedAt: { userId: auth.user.userId, recordedAt: today } },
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
    const [permissions, roles] = await Promise.all([
      resolveUserPermissions(auth.user.userId),
      prisma.userRole.findMany({ where: { userId: auth.user.userId }, include: { role: true } }),
    ]);
    const token = issueToken({
      userId: profile.userId,
      email: profile.email,
      permissions: [...permissions],
      roles: roles.map((entry) => entry.role.roleName),
      subscriptionStatus: profile.subscriptionStatus,
      onboardingCompleted: true,
    });
    await setAuthCookie(token);
    return ok({ profile, token, permissions: [...permissions], roles: roles.map((entry) => entry.role.roleName) });
  } catch (error) {
    return fail(error);
  }
}
