import type { NextRequest } from "next/server";
import { ok } from "@/lib/api";
import { authenticate } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { workoutPlanInclude } from "@/lib/assigned-workouts";

export async function GET(request: NextRequest) {
  const auth = await authenticate(request);
  if ("error" in auth) return auth.error;
  const status = request.nextUrl.searchParams.get("status") ?? undefined;
  const plans = await prisma.coachWorkoutPlan.findMany({
    where: {
      clientUserId: auth.user.userId,
      ...(status ? { status } : { status: { in: ["assigned", "in_progress", "completed", "missed"] } }),
    },
    include: workoutPlanInclude,
    orderBy: [{ status: "asc" }, { dueDate: "asc" }, { assignedDate: "desc" }],
  });
  return ok({ plans });
}
