import type { NextRequest } from "next/server";
import { ok } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "coach:manage_clients");
  if ("error" in auth) return auth.error;
  const clients = await prisma.coachClientRelationship.findMany({
    where: { coachUserId: auth.user.userId, status: "active" },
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
          workoutSessions: { orderBy: { startedAt: "desc" }, take: 5 },
          nutritionLogs: { orderBy: { loggedAt: "desc" }, take: 5 },
        },
      },
    },
    orderBy: { startedAt: "desc" },
  });
  const stats = {
    clients: clients.length,
    exerciseTasks: clients.reduce((total, relationship) => total + relationship.client.assignedTasks.filter((task) => task.taskType === "exercise").length, 0),
    dietTasks: clients.reduce((total, relationship) => total + relationship.client.assignedTasks.filter((task) => task.taskType === "diet").length, 0),
    completedTasks: clients.reduce((total, relationship) => total + relationship.client.assignedTasks.filter((task) => task.status === "completed").length, 0),
  };
  return ok({ clients, stats });
}
