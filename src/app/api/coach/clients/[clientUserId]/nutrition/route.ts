import type { NextRequest } from "next/server";
import { forbidden } from "@/lib/permissions";
import { ok } from "@/lib/api";
import { ensureOwnResourceOrCoachConsent, guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest, context: { params: Promise<{ clientUserId: string }> }) {
  const auth = await guard(request, "coach:view_client_logs");
  if ("error" in auth) return auth.error;
  const { clientUserId } = await context.params;
  if (!(await ensureOwnResourceOrCoachConsent({ actorUserId: auth.user.userId, ownerUserId: clientUserId, access: "nutrition" }))) {
    return forbidden("Client nutrition consent is required");
  }
  const logs = await prisma.dailyNutritionLog.findMany({
    where: { userId: clientUserId },
    include: { food: true },
    orderBy: { loggedAt: "desc" },
    take: 50,
  });
  return ok({ logs });
}
