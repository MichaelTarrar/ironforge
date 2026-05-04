import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { ensureCoachWorkoutAccess, planCreateData, workoutPlanInclude } from "@/lib/assigned-workouts";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { coachWorkoutPlanSchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "coach:assign_programs");
  if ("error" in auth) return auth.error;
  const clientUserId = request.nextUrl.searchParams.get("clientUserId") ?? undefined;
  const plans = await prisma.coachWorkoutPlan.findMany({
    where: { coachUserId: auth.user.userId, ...(clientUserId ? { clientUserId } : {}) },
    include: workoutPlanInclude,
    orderBy: [{ status: "asc" }, { dueDate: "asc" }, { createdAt: "desc" }],
    take: 100,
  });
  return ok({ plans });
}

export async function POST(request: NextRequest) {
  try {
    const auth = await guard(request, "coach:assign_programs");
    if ("error" in auth) return auth.error;
    const input = await parseJson(request, coachWorkoutPlanSchema);
    const relationship = await ensureCoachWorkoutAccess(auth.user.userId, input.clientUserId);
    if (!relationship) return NextResponse.json({ error: "Active coach-client workout consent is required" }, { status: 403 });
    const plan = await prisma.coachWorkoutPlan.create({
      data: planCreateData(input, auth.user.userId),
      include: workoutPlanInclude,
    });
    return ok({ plan }, 201);
  } catch (error) {
    return fail(error);
  }
}
