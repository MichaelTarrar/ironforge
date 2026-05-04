import type { NextRequest } from "next/server";
import { ok } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "coach:manage_clients");
  if ("error" in auth) return auth.error;
  const today = new Date(new Date().toISOString().slice(0, 10));
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - 6);
  const relationships = await prisma.coachClientRelationship.findMany({
    where: { coachUserId: auth.user.userId, status: { in: ["active", "pending"] } },
    include: {
      client: {
        include: {
          athleteProfile: true,
          assignedTasks: {
            where: { assignedByUserId: auth.user.userId },
            orderBy: { createdAt: "desc" },
            take: 10,
          },
          coachDietPlansReceived: {
            where: { coachUserId: auth.user.userId, status: "active" },
            orderBy: { createdAt: "desc" },
            take: 1,
          },
          coachWorkoutPlansReceived: {
            where: { coachUserId: auth.user.userId, status: { in: ["assigned", "in_progress", "completed"] } },
            include: { completions: { orderBy: { createdAt: "desc" }, take: 1 } },
            orderBy: { createdAt: "desc" },
            take: 10,
          },
          workoutSessions: { orderBy: { startedAt: "desc" }, take: 5 },
          nutritionLogs: { orderBy: { loggedAt: "desc" }, take: 5 },
        },
      },
    },
    orderBy: { startedAt: "desc" },
  });
  const clients = await Promise.all(relationships.map(async (relationship) => {
    if (relationship.status !== "active") return { ...relationship, nutritionCompliancePct: 0, workoutAdherencePct: 0, lastClientLogAt: null };
    const activePlan = relationship.client.coachDietPlansReceived[0];
    const [todayNutrition, weeklyWorkouts] = await Promise.all([
      relationship.accessNutrition && relationship.clientConsent
        ? prisma.dailyNutritionLog.aggregate({
            where: { userId: relationship.clientUserId, logDate: today },
            _sum: { caloriesLogged: true, proteinLogged: true },
          })
        : Promise.resolve({ _sum: { caloriesLogged: 0, proteinLogged: 0 } }),
      relationship.accessWorkouts && relationship.clientConsent
        ? prisma.workoutSession.count({ where: { userId: relationship.clientUserId, status: "completed", startedAt: { gte: weekStart } } })
        : Promise.resolve(0),
    ]);
    const calorieTarget = activePlan?.caloriesTarget ?? 0;
    const proteinTarget = activePlan?.proteinGTarget ?? 0;
    const caloriePct = calorieTarget ? Number(todayNutrition._sum.caloriesLogged ?? 0) / calorieTarget : 0;
    const proteinPct = proteinTarget ? Number(todayNutrition._sum.proteinLogged ?? 0) / proteinTarget : 0;
    const nutritionCompliancePct = activePlan ? Math.round(Math.min(100, ((caloriePct + proteinPct) / 2) * 100)) : 0;
    const workoutAdherencePct = Math.round(Math.min(100, (weeklyWorkouts / Math.max(1, relationship.client.athleteProfile?.availableDaysPerWeek ?? 1)) * 100));
    const latestNutrition = relationship.client.nutritionLogs[0]?.loggedAt;
    const latestWorkout = relationship.client.workoutSessions[0]?.startedAt;
    const lastClientLogAt = [latestNutrition, latestWorkout].filter(Boolean).sort((a, b) => new Date(b as Date).getTime() - new Date(a as Date).getTime())[0] ?? null;
    return { ...relationship, nutritionCompliancePct, workoutAdherencePct, lastClientLogAt };
  }));
  const activeClients = clients.filter((relationship) => relationship.status === "active");
  const pendingClients = clients.filter((relationship) => relationship.status === "pending");
  const stats = {
    clients: activeClients.length,
    pendingClients: pendingClients.length,
    assignedDietPlans: activeClients.filter((relationship) => relationship.client.coachDietPlansReceived.length).length,
    assignedWorkoutPlans: activeClients.reduce((total, relationship) => total + relationship.client.coachWorkoutPlansReceived.length, 0),
    belowNutritionThreshold: activeClients.filter((relationship: any) => relationship.nutritionCompliancePct > 0 && relationship.nutritionCompliancePct < 90).length,
    completedToday: activeClients.filter((relationship: any) => relationship.workoutAdherencePct >= 100).length,
    exerciseTasks: activeClients.reduce((total, relationship) => total + relationship.client.coachWorkoutPlansReceived.length, 0),
    dietTasks: activeClients.reduce((total, relationship) => total + relationship.client.assignedTasks.filter((task) => task.taskType === "diet").length, 0),
    completedTasks: activeClients.reduce((total, relationship) => total + relationship.client.coachWorkoutPlansReceived.filter((task) => task.status === "completed").length, 0),
  };
  return ok({ clients: activeClients, pendingClients, stats });
}
