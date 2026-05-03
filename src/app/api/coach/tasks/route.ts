import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { fail, ok, parseJson } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { assignedTaskSchema, assignedTaskUpdateSchema } from "@/lib/validators";

async function roleNames(userId: string) {
  const roles = await prisma.userRole.findMany({ where: { userId }, include: { role: true } });
  return roles.map((entry) => entry.role.roleName);
}

async function canManageClient(actorUserId: string, clientUserId: string, taskType?: string) {
  const roles = await roleNames(actorUserId);
  if (roles.includes("admin")) return true;
  const relationship = await prisma.coachClientRelationship.findFirst({
    where: {
      coachUserId: actorUserId,
      clientUserId,
      status: "active",
      clientConsent: true,
      ...(taskType === "diet" ? { accessNutrition: true } : {}),
      ...(taskType === "exercise" ? { accessWorkouts: true } : {}),
    },
  });
  return Boolean(relationship);
}

export async function GET(request: NextRequest) {
  const auth = await guard(request, "coach:assign_programs");
  if ("error" in auth) return auth.error;
  const roles = await roleNames(auth.user.userId);
  const tasks = await prisma.coachAssignedTask.findMany({
    where: roles.includes("admin") ? {} : { assignedByUserId: auth.user.userId },
    include: {
      client: { select: { userId: true, displayName: true, username: true, email: true, subscriptionStatus: true } },
      assignedBy: { select: { displayName: true, username: true, email: true } },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
  });
  return ok({ tasks });
}

export async function POST(request: NextRequest) {
  try {
    const auth = await guard(request, "coach:assign_programs");
    if ("error" in auth) return auth.error;
    const input = await parseJson(request, assignedTaskSchema);
    const client = await prisma.user.findFirst({
      where: { userId: input.clientUserId, userRoles: { some: { role: { roleName: "premium_user" } } } },
    });
    if (!client) return NextResponse.json({ error: "Only premium users can receive coach assignments" }, { status: 422 });
    if (!(await canManageClient(auth.user.userId, input.clientUserId, input.taskType))) {
      return NextResponse.json({ error: "Active coach assignment with access is required" }, { status: 403 });
    }
    const task = await prisma.coachAssignedTask.create({
      data: {
        clientUserId: input.clientUserId,
        assignedByUserId: auth.user.userId,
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
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await guard(request, "coach:assign_programs");
    if ("error" in auth) return auth.error;
    const body = await request.json().catch(() => ({}));
    const taskId = String(body.taskId ?? "");
    const input = assignedTaskUpdateSchema.parse(body);
    const task = await prisma.coachAssignedTask.findUnique({ where: { taskId } });
    if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });
    if (!(await canManageClient(auth.user.userId, task.clientUserId, task.taskType))) {
      return NextResponse.json({ error: "Active coach assignment with access is required" }, { status: 403 });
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
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await guard(request, "coach:assign_programs");
    if ("error" in auth) return auth.error;
    const taskId = request.nextUrl.searchParams.get("taskId") ?? "";
    const task = await prisma.coachAssignedTask.findUnique({ where: { taskId } });
    if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });
    if (!(await canManageClient(auth.user.userId, task.clientUserId, task.taskType))) {
      return NextResponse.json({ error: "Active coach assignment with access is required" }, { status: 403 });
    }
    await prisma.coachAssignedTask.delete({ where: { taskId } });
    return ok({ deleted: true, taskId });
  } catch (error) {
    return fail(error);
  }
}
