import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok } from "@/lib/api";
import { authenticate } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { assignedTaskUpdateSchema } from "@/lib/validators";

async function userRoles(userId: string) {
  const roles = await prisma.userRole.findMany({ where: { userId }, include: { role: true } });
  return roles.map((entry) => entry.role.roleName);
}

export async function GET(request: NextRequest) {
  const auth = await authenticate(request);
  if ("error" in auth) return auth.error;
  const roles = await userRoles(auth.user.userId);
  const premium = roles.includes("premium_user") || roles.includes("coach") || roles.includes("admin");
  const taskType = request.nextUrl.searchParams.get("type") ?? undefined;

  if (!premium) {
    const latestRequest = await prisma.subscriptionApprovalRequest.findFirst({
      where: { userId: auth.user.userId },
      orderBy: { requestedAt: "desc" },
    });
    return ok({ premium: false, tasks: [], latestRequest });
  }

  const [coachRelationship, tasks] = await Promise.all([
    prisma.coachClientRelationship.findFirst({
      where: { clientUserId: auth.user.userId, status: "active" },
      include: { coach: { select: { userId: true, displayName: true, username: true, email: true } } },
      orderBy: { startedAt: "desc" },
    }),
    prisma.coachAssignedTask.findMany({
      where: { clientUserId: auth.user.userId, ...(taskType ? { taskType } : {}) },
      include: { assignedBy: { select: { displayName: true, username: true, email: true } } },
      orderBy: [{ status: "asc" }, { startsAt: "desc" }],
    }),
  ]);

  return ok({ premium: true, coachRelationship, tasks });
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await authenticate(request);
    if ("error" in auth) return auth.error;
    const body = await request.json().catch(() => ({}));
    const taskId = String(body.taskId ?? "");
    const input = assignedTaskUpdateSchema.parse(body);
    const task = await prisma.coachAssignedTask.findUnique({ where: { taskId } });
    if (!task || task.clientUserId !== auth.user.userId) return NextResponse.json({ error: "Task not found" }, { status: 404 });
    const status = input.status ?? "completed";
    const updated = await prisma.coachAssignedTask.update({
      where: { taskId },
      data: {
        status,
        completedAt: status === "completed" ? new Date() : null,
      },
      include: { assignedBy: { select: { displayName: true, username: true, email: true } } },
    });
    return ok({ task: updated });
  } catch (error) {
    return fail(error);
  }
}
