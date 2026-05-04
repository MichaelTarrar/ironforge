import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { ok } from "@/lib/api";
import { ensureCoachWorkoutAccess, workoutPlanInclude } from "@/lib/assigned-workouts";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest, context: { params: Promise<{ clientUserId: string }> }) {
  const auth = await guard(request, "coach:view_client_logs");
  if ("error" in auth) return auth.error;
  const { clientUserId } = await context.params;
  const relationship = await ensureCoachWorkoutAccess(auth.user.userId, clientUserId);
  if (!relationship) return NextResponse.json({ error: "Active coach-client workout consent is required" }, { status: 403 });
  const plans = await prisma.coachWorkoutPlan.findMany({
    where: { coachUserId: auth.user.userId, clientUserId },
    include: workoutPlanInclude,
    orderBy: [{ status: "asc" }, { dueDate: "asc" }, { createdAt: "desc" }],
  });
  return ok({ plans });
}
