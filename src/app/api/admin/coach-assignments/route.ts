import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { adminCoachAssignmentSchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "admin:view_all_users");
  if ("error" in auth) return auth.error;
  const [coaches, clients, relationships] = await Promise.all([
    prisma.user.findMany({
      where: { isActive: true, userRoles: { some: { role: { roleName: "coach" } } } },
      select: { userId: true, displayName: true, username: true, email: true },
      orderBy: { displayName: "asc" },
    }),
    prisma.user.findMany({
      where: { isActive: true, userRoles: { some: { role: { roleName: "premium_user" } } } },
      select: { userId: true, displayName: true, username: true, email: true, subscriptionStatus: true },
      orderBy: { displayName: "asc" },
    }),
    prisma.coachClientRelationship.findMany({
      include: {
        coach: { select: { userId: true, displayName: true, username: true, email: true } },
        client: { select: { userId: true, displayName: true, username: true, email: true, subscriptionStatus: true } },
      },
      orderBy: { startedAt: "desc" },
    }),
  ]);
  return ok({ coaches, clients, relationships });
}

export async function POST(request: NextRequest) {
  try {
    const auth = await guard(request, "admin:assign_roles");
    if ("error" in auth) return auth.error;
    const input = await parseJson(request, adminCoachAssignmentSchema);
    const [coach, client] = await Promise.all([
      prisma.user.findFirst({
        where: { userId: input.coachUserId, isActive: true, userRoles: { some: { role: { roleName: "coach" } } } },
      }),
      prisma.user.findFirst({
        where: { userId: input.clientUserId, isActive: true, userRoles: { some: { role: { roleName: "premium_user" } } } },
      }),
    ]);
    if (!coach) return NextResponse.json({ error: "Selected coach is unavailable" }, { status: 422 });
    if (!client) return NextResponse.json({ error: "Only premium users can be assigned to a coach" }, { status: 422 });

    const relationship = await prisma.coachClientRelationship.upsert({
      where: { coachUserId_clientUserId: { coachUserId: input.coachUserId, clientUserId: input.clientUserId } },
      update: {
        status: input.status,
        clientConsent: input.clientConsent,
        accessNutrition: input.accessNutrition,
        accessWorkouts: input.accessWorkouts,
        accessMetrics: input.accessMetrics,
        planDurationLabel: input.planDurationLabel,
        contractStartDate: input.contractStartDate ? new Date(input.contractStartDate) : undefined,
        contractEndDate: input.contractEndDate ? new Date(input.contractEndDate) : undefined,
        endedAt: input.status === "active" ? null : new Date(),
      },
      create: {
        coachUserId: input.coachUserId,
        clientUserId: input.clientUserId,
        status: input.status,
        clientConsent: input.clientConsent,
        accessNutrition: input.accessNutrition,
        accessWorkouts: input.accessWorkouts,
        accessMetrics: input.accessMetrics,
        planDurationLabel: input.planDurationLabel,
        contractStartDate: input.contractStartDate ? new Date(input.contractStartDate) : undefined,
        contractEndDate: input.contractEndDate ? new Date(input.contractEndDate) : undefined,
      },
      include: {
        coach: { select: { userId: true, displayName: true, username: true, email: true } },
        client: { select: { userId: true, displayName: true, username: true, email: true, subscriptionStatus: true } },
      },
    });
    return ok({ relationship }, 201);
  } catch (error) {
    return fail(error);
  }
}
