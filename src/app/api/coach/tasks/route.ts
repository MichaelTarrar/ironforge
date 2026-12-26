import { Prisma } from "@/generated/prisma/client";
import { ok, parseJson } from "@/lib/api";
import type { SessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { assignedTaskSchema, assignedTaskUpdateSchema } from "@/lib/validators";

async function canManageClient(me: SessionUser, clientUserId: string, taskType?: string) {
  if (me.roles.includes("admin")) return true;
  const relationship = await prisma.coachClientRelationship.findFirst({
    where: {
      coachUserId: me.userId,
      clientUserId,
      status: "active",
      clientConsent: true,
      ...(taskType === "diet" ? { accessNutrition: true } : {}),
      ...(taskType === "exercise" ? { accessWorkouts: true } : {}),
    },
  });
  return Boolean(relationship);
}

export const GET = route("coach:assign_programs", async ({ me }) => {
  const tasks = await prisma.coachAssignedTask.findMany({
    where: me.roles.includes("admin") ? {} : { assignedByUserId: me.userId },
    include: {
      client: { select: { userId: true, displayName: true, username: true, email: true, subscriptionStatus: true } },
      assignedBy: { select: { displayName: true, username: true, email: true } },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
  });
  return ok({ tasks });
});

export const POST = route("coach:assign_programs", async ({ request, me }) => {
  const input = await parseJson(request, assignedTaskSchema);
  const client = await prisma.user.findFirst({
    where: { userId: input.clientUserId, userRoles: { some: { role: { roleName: "premium_user" } } } },
  });
  if (!client) return problem("Only premium users can receive coach assignments", 422);
  if (!(await canManageClient(me, input.clientUserId, input.taskType))) {
    return problem("Active coach assignment with access is required", 403);
  }
  const task = await prisma.coachAssignedTask.create({
    data: {
      clientUserId: input.clientUserId,
      assignedByUserId: me.userId,
      taskType: input.taskType,
      title: input.title,
      description: input.description,
      details: input.details as Prisma.InputJsonValue | undefined,
      startsAt: input.startsAt ? new Date(input.startsAt) : new Date(),
      dueAt: input.dueAt ? new Date(input.dueAt) : null,
    },
    include: {
      client: { select: { userId: true, displayName: true, username: true, email: true, subscriptionStatus: true } },
      assignedBy: { select: { displayName: true, username: true, email: true } },
    },
  });
  return ok({ task }, 201);
});

export const PATCH = route("coach:assign_programs", async ({ request, me }) => {
  const body = await request.json().catch(() => ({}));
  const taskId = String(body.taskId ?? "");
  const input = assignedTaskUpdateSchema.parse(body);
  const task = await prisma.coachAssignedTask.findUnique({ where: { taskId } });
  if (!task) return problem("Task not found", 404);
  if (!(await canManageClient(me, task.clientUserId, task.taskType))) {
    return problem("Active coach assignment with access is required", 403);
  }
  const completedAt = input.status ? (input.status === "completed" ? new Date() : null) : undefined;
  const updated = await prisma.coachAssignedTask.update({
    where: { taskId },
    data: {
      title: input.title,
      description: input.description,
      details: input.details as Prisma.InputJsonValue | undefined,
      status: input.status,
      startsAt: input.startsAt ? new Date(input.startsAt) : undefined,
      dueAt: input.dueAt === null ? null : input.dueAt ? new Date(input.dueAt) : undefined,
      completedAt,
    },
    include: {
      client: { select: { userId: true, displayName: true, username: true, email: true, subscriptionStatus: true } },
      assignedBy: { select: { displayName: true, username: true, email: true } },
    },
  });
  return ok({ task: updated });
});

export const DELETE = route("coach:assign_programs", async ({ request, me }) => {
  const taskId = request.nextUrl.searchParams.get("taskId") ?? "";
  const task = await prisma.coachAssignedTask.findUnique({ where: { taskId } });
  if (!task) return problem("Task not found", 404);
  if (!(await canManageClient(me, task.clientUserId, task.taskType))) {
    return problem("Active coach assignment with access is required", 403);
  }
  await prisma.coachAssignedTask.delete({ where: { taskId } });
  return ok({ deleted: true, taskId });
});
