import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { ok } from "@/lib/api";
import { authenticate } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { workoutPlanInclude } from "@/lib/assigned-workouts";

export async function GET(request: NextRequest, context: { params: Promise<{ planId: string }> }) {
  const auth = await authenticate(request);
  if ("error" in auth) return auth.error;
  const { planId } = await context.params;
  const plan = await prisma.coachWorkoutPlan.findFirst({
    where: { planId, clientUserId: auth.user.userId },
    include: workoutPlanInclude,
  });
  if (!plan) return NextResponse.json({ error: "Assigned workout not found" }, { status: 404 });
  return ok({ plan });
}
