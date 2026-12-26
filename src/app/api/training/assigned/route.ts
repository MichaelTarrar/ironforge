import { ok } from "@/lib/api";
import { workoutPlanInclude } from "@/lib/assigned-workouts";
import { prisma } from "@/lib/prisma";
import { route } from "@/lib/route";

export const GET = route(null, async ({ request, me }) => {
  const status = request.nextUrl.searchParams.get("status") ?? undefined;
  const plans = await prisma.coachWorkoutPlan.findMany({
    where: {
      clientUserId: me.userId,
      ...(status ? { status } : { status: { in: ["assigned", "in_progress", "completed", "missed"] } }),
    },
    include: workoutPlanInclude,
    orderBy: [{ status: "asc" }, { dueDate: "asc" }, { assignedDate: "desc" }],
  });
  return ok({ plans });
});
