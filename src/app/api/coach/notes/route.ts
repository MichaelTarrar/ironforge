import type { NextRequest } from "next/server";
import { forbidden } from "@/lib/permissions";
import { fail, ok, parseJson } from "@/lib/api";
import { ensureOwnResourceOrCoachConsent, guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { coachNoteSchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "coach:manage_clients");
  if ("error" in auth) return auth.error;
  const clientUserId = request.nextUrl.searchParams.get("clientUserId");
  if (!clientUserId) {
    const notes = await prisma.coachNote.findMany({
      where: { coachUserId: auth.user.userId },
      include: { client: { select: { userId: true, displayName: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return ok({ notes });
  }
  if (!(await ensureOwnResourceOrCoachConsent({ actorUserId: auth.user.userId, ownerUserId: clientUserId, access: "workouts" }))) {
    return forbidden("Active coach-client consent is required");
  }
  const notes = await prisma.coachNote.findMany({
    where: { coachUserId: auth.user.userId, clientUserId },
    orderBy: { createdAt: "desc" },
  });
  return ok({ notes });
}

export async function POST(request: NextRequest) {
  try {
    const auth = await guard(request, "coach:manage_clients");
    if ("error" in auth) return auth.error;
    const input = await parseJson(request, coachNoteSchema);
    if (!(await ensureOwnResourceOrCoachConsent({ actorUserId: auth.user.userId, ownerUserId: input.clientUserId, access: "workouts" }))) {
      return forbidden("Active coach-client consent is required");
    }
    const note = await prisma.coachNote.create({
      data: { coachUserId: auth.user.userId, clientUserId: input.clientUserId, content: input.content, isPrivate: input.isPrivate },
    });
    return ok({ note }, 201);
  } catch (error) {
    return fail(error);
  }
}
