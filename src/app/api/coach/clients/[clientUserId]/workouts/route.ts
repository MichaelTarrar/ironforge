import type { NextRequest } from "next/server";
import { forbidden } from "@/lib/permissions";
import { ok } from "@/lib/api";
import { ensureOwnResourceOrCoachConsent, guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest, context: { params: Promise<{ clientUserId: string }> }) {
  const auth = await guard(request, "coach:view_client_logs");
  if ("error" in auth) return auth.error;
  const { clientUserId } = await context.params;
  if (!(await ensureOwnResourceOrCoachConsent({ actorUserId: auth.user.userId, ownerUserId: clientUserId, access: "workouts" }))) {
    return forbidden("Client workout consent is required");
  }
  const sessions = await prisma.workoutSession.findMany({
    where: { userId: clientUserId },
    include: { sets: { include: { exercise: true } } },
    orderBy: { startedAt: "desc" },
    take: 30,
  });
  return ok({ sessions });
}
