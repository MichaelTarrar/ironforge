import { ok } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { assignedTaskUpdateSchema } from "@/lib/validators";

export const GET = route(null, async ({ request, me }) => {
  const taskType = request.nextUrl.searchParams.get("type") ?? undefined;

  if (!me.roles.includes("premium_user")) {
    return ok({ premium: false, tasks: [] });
  }

  const [coachRelationship, tasks] = await Promise.all([
    prisma.coachClientRelationship.findFirst({
      where: { clientUserId: me.userId, status: "active" },
      include: { coach: { select: { userId: true, displayName: true, username: true, email: true } } },
      orderBy: { startedAt: "desc" },
    }),
    prisma.coachAssignedTask.findMany({
      where: { clientUserId: me.userId, ...(taskType ? { taskType } : {}) },
      include: { assignedBy: { select: { displayName: true, username: true, email: true } } },
      orderBy: [{ status: "asc" }, { startsAt: "desc" }],
    }),
  ]);

  return ok({ premium: true, coachRelationship, tasks });
});

export const PATCH = route(null, async ({ request, me }) => {
  const body = await request.json().catch(() => ({}));
  const taskId = String(body.taskId ?? "");
  const input = assignedTaskUpdateSchema.parse(body);
  const task = await prisma.coachAssignedTask.findUnique({ where: { taskId } });
  if (!task || task.clientUserId !== me.userId) return problem("Task not found", 404);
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
});
