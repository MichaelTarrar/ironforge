import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { ok } from "@/lib/api";
import { authenticate } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { workoutPlanInclude } from "@/lib/assigned-workouts";

export async function POST(request: NextRequest, context: { params: Promise<{ planId: string }> }) {
  const auth = await authenticate(request);
  if ("error" in auth) return auth.error;
  const { planId } = await context.params;
  const plan = await prisma.coachWorkoutPlan.findFirst({
    where: { planId, clientUserId: auth.user.userId },
    include: workoutPlanInclude,
  });
  if (!plan) return NextResponse.json({ error: "Assigned workout not found" }, { status: 404 });
  if (["completed", "cancelled"].includes(plan.status)) {
    return NextResponse.json({ error: `This assigned workout is already ${plan.status}` }, { status: 422 });
  }
  const session = await prisma.workoutSession.create({
    data: {
      userId: auth.user.userId,
      title: plan.title,
      workoutType: plan.workoutType,
      workoutDate: new Date(new Date().toISOString().slice(0, 10)),
      sessionType: "assigned",
      status: "in_progress",
      notes: plan.notes,
    },
  });
  const completion = await prisma.assignedWorkoutCompletion.create({
    data: {
      planId,
      clientUserId: auth.user.userId,
      workoutSessionId: session.sessionId,
      status: "in_progress",
      missingRequirements: ["Workout started. Submit logged details to validate completion."],
    },
  });
  const updatedPlan = await prisma.coachWorkoutPlan.update({
    where: { planId },
    data: { status: "in_progress" },
    include: workoutPlanInclude,
  });
  return ok({ plan: updatedPlan, session, completion }, 201);
}
