import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { ok } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest, context: { params: Promise<{ clientUserId: string }> }) {
  const auth = await guard(request, "coach:manage_clients");
  if ("error" in auth) return auth.error;
  const { clientUserId } = await context.params;
  const relationship = await prisma.coachClientRelationship.findFirst({
    where: { coachUserId: auth.user.userId, clientUserId, status: "active" },
    include: { client: { select: { userId: true, displayName: true, username: true, email: true, subscriptionStatus: true, heightCm: true, biologicalSex: true, athleteProfile: true } } },
  });
  if (!relationship) return NextResponse.json({ error: "Client relationship not found" }, { status: 404 });
  const [bodyMetrics, nutritionLogs, workoutSessions, workoutPlans, mesocycles, notes, dietPlan, completions, reports] = await Promise.all([
    relationship.accessMetrics && relationship.clientConsent
      ? prisma.bodyMetric.findMany({ where: { userId: clientUserId }, orderBy: { recordedAt: "desc" }, take: 30 })
      : Promise.resolve([]),
    relationship.accessNutrition && relationship.clientConsent
      ? prisma.dailyNutritionLog.findMany({ where: { userId: clientUserId }, include: { food: true }, orderBy: { loggedAt: "desc" }, take: 50 })
      : Promise.resolve([]),
    relationship.accessWorkouts && relationship.clientConsent
      ? prisma.workoutSession.findMany({ where: { userId: clientUserId }, include: { sets: { include: { exercise: true } } }, orderBy: { startedAt: "desc" }, take: 20 })
      : Promise.resolve([]),
    relationship.accessWorkouts && relationship.clientConsent
      ? prisma.coachWorkoutPlan.findMany({ where: { coachUserId: auth.user.userId, clientUserId }, include: { completions: { orderBy: { createdAt: "desc" }, take: 1 } }, orderBy: { createdAt: "desc" }, take: 10 })
      : Promise.resolve([]),
    prisma.userMesocycle.findMany({ where: { userId: clientUserId }, include: { template: true }, orderBy: { startDate: "desc" }, take: 10 }),
    prisma.coachNote.findMany({ where: { coachUserId: auth.user.userId, clientUserId }, orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.coachDietPlan.findFirst({ where: { coachUserId: auth.user.userId, clientUserId, status: "active" }, orderBy: { createdAt: "desc" } }),
    prisma.dietPlanDayCompletion.findMany({ where: { clientUserId }, orderBy: { logDate: "desc" }, take: 14 }),
    prisma.coachReport.findMany({ where: { coachUserId: auth.user.userId, clientUserId }, orderBy: { createdAt: "desc" }, take: 10 }),
  ]);
  return ok({ relationship, client: relationship.client, bodyMetrics, nutritionLogs, workoutSessions, workoutPlans, mesocycles, notes, dietPlan, completions, reports });
}
