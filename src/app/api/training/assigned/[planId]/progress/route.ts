import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { evaluateAssignedWorkoutCompletion, workoutPlanInclude } from "@/lib/assigned-workouts";
import { ok } from "@/lib/api";
import { authenticate } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest, context: { params: Promise<{ planId: string }> }) {
  const auth = await authenticate(request);
  if ("error" in auth) return auth.error;
  const { planId } = await context.params;
  const plan = await prisma.coachWorkoutPlan.findFirst({
    where: { planId, clientUserId: auth.user.userId },
    include: workoutPlanInclude,
  });
  if (!plan) return NextResponse.json({ error: "Assigned workout not found" }, { status: 404 });
  const latestSession = plan.completions[0]?.workoutSession;
  const evaluation = latestSession ? evaluateAssignedWorkoutCompletion(plan, latestSession) : null;
  return ok({
    plan,
    latestCompletion: plan.completions[0] ?? null,
    latestSession,
    evaluation,
  });
}
