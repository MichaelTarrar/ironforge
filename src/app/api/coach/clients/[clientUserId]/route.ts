import { ok } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";

export const GET = route<{ clientUserId: string }>("coach:manage_clients", async ({ me, params: { clientUserId } }) => {
  const relationship = await prisma.coachClientRelationship.findFirst({
    where: { coachUserId: me.userId, clientUserId, status: "active" },
    include: { client: { select: { userId: true, displayName: true, username: true, email: true, subscriptionStatus: true, heightCm: true, biologicalSex: true, athleteProfile: true } } },
  });
  if (!relationship) return problem("Client relationship not found", 404);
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
      ? prisma.coachWorkoutPlan.findMany({ where: { coachUserId: me.userId, clientUserId }, include: { completions: { orderBy: { createdAt: "desc" }, take: 1 } }, orderBy: { createdAt: "desc" }, take: 10 })
      : Promise.resolve([]),
    prisma.userMesocycle.findMany({ where: { userId: clientUserId }, include: { template: true }, orderBy: { startDate: "desc" }, take: 10 }),
    prisma.coachNote.findMany({ where: { coachUserId: me.userId, clientUserId }, orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.coachDietPlan.findFirst({ where: { coachUserId: me.userId, clientUserId, status: "active" }, orderBy: { createdAt: "desc" } }),
    prisma.dietPlanDayCompletion.findMany({ where: { clientUserId }, orderBy: { logDate: "desc" }, take: 14 }),
    prisma.coachReport.findMany({ where: { coachUserId: me.userId, clientUserId }, orderBy: { createdAt: "desc" }, take: 10 }),
  ]);
  return ok({ relationship, client: relationship.client, bodyMetrics, nutritionLogs, workoutSessions, workoutPlans, mesocycles, notes, dietPlan, completions, reports });
});
