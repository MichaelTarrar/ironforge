import { ok, parseJson } from "@/lib/api";
import { canView } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { coachNoteSchema } from "@/lib/validators";

export const GET = route("coach:manage_clients", async ({ request, me }) => {
  const clientUserId = request.nextUrl.searchParams.get("clientUserId");
  if (!clientUserId) {
    const notes = await prisma.coachNote.findMany({
      where: { coachUserId: me.userId },
      include: { client: { select: { userId: true, displayName: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return ok({ notes });
  }
  if (!(await canView(me.userId, clientUserId, "workouts"))) {
    return problem("Active coach-client consent is required", 403);
  }
  const notes = await prisma.coachNote.findMany({
    where: { coachUserId: me.userId, clientUserId },
    orderBy: { createdAt: "desc" },
  });
  return ok({ notes });
});

export const POST = route("coach:manage_clients", async ({ request, me }) => {
  const input = await parseJson(request, coachNoteSchema);
  if (!(await canView(me.userId, input.clientUserId, "workouts"))) {
    return problem("Active coach-client consent is required", 403);
  }
  const note = await prisma.coachNote.create({
    data: { coachUserId: me.userId, clientUserId: input.clientUserId, content: input.content, isPrivate: input.isPrivate },
  });
  return ok({ note }, 201);
});
