import { ok, parseJson } from "@/lib/api";
import { ensureCoachWorkoutAccess, planCreateData, workoutPlanInclude } from "@/lib/assigned-workouts";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { coachWorkoutPlanSchema } from "@/lib/validators";

export const GET = route("coach:assign_programs", async ({ request, me }) => {
  const clientUserId = request.nextUrl.searchParams.get("clientUserId") ?? undefined;
  const plans = await prisma.coachWorkoutPlan.findMany({
    where: { coachUserId: me.userId, ...(clientUserId ? { clientUserId } : {}) },
    include: workoutPlanInclude,
    orderBy: [{ status: "asc" }, { dueDate: "asc" }, { createdAt: "desc" }],
    take: 100,
  });
  return ok({ plans });
});

export const POST = route("coach:assign_programs", async ({ request, me }) => {
  const input = await parseJson(request, coachWorkoutPlanSchema);
  const relationship = await ensureCoachWorkoutAccess(me.userId, input.clientUserId);
  if (!relationship) return problem("Active coach-client workout consent is required", 403);
  const plan = await prisma.coachWorkoutPlan.create({
    data: planCreateData(input, me.userId),
    include: workoutPlanInclude,
  });
  return ok({ plan }, 201);
});
