import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { hasManagementRole } from "@/lib/permissions";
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
      userRoles: {
        include: { role: true },
      },
    },
  });
  const roleNames = profile?.userRoles.map((entry) => entry.role.roleName) ?? [];
  return ok({ profile, roles: roleNames, isManagementRole: hasManagementRole(roleNames) });
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await authenticate(request);
    if ("error" in auth) return auth.error;
    const input = await parseJson(request, profileSchema);
    if (input.email || input.username) {
      const duplicate = await prisma.user.findFirst({
        where: {
          userId: { not: auth.user.userId },
          OR: [
            input.email ? { email: input.email.toLowerCase() } : undefined,
            input.username ? { username: input.username } : undefined,
          ].filter(Boolean) as any[],
        },
        select: { userId: true },
      });
      if (duplicate) {
        return NextResponse.json({ error: "Email or username is already in use" }, { status: 409 });
      }
    }
    const user = await prisma.user.update({
      where: { userId: auth.user.userId },
      data: {
        email: input.email?.toLowerCase(),
        username: input.username,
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
        userRoles: {
          include: { role: true },
        },
      },
    });
    const roleNames = user.userRoles.map((entry) => entry.role.roleName);
    return ok({ profile: user, roles: roleNames, isManagementRole: hasManagementRole(roleNames) });
  } catch (error) {
    return fail(error);
  }
}
