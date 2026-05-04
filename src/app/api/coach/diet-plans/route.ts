import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { coachDietPlanSchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "coach:assign_programs");
  if ("error" in auth) return auth.error;
  const clientUserId = request.nextUrl.searchParams.get("clientUserId") ?? undefined;
  const plans = await prisma.coachDietPlan.findMany({
    where: { coachUserId: auth.user.userId, ...(clientUserId ? { clientUserId } : {}) },
    include: {
      client: { select: { userId: true, displayName: true, username: true, email: true, subscriptionStatus: true } },
      completions: { orderBy: { logDate: "desc" }, take: 14 },
    },
    orderBy: [{ status: "asc" }, { startDate: "desc" }],
    take: 100,
  });
  return ok({ plans });
}

export async function POST(request: NextRequest) {
  try {
    const auth = await guard(request, "coach:assign_programs");
    if ("error" in auth) return auth.error;
    const input = await parseJson(request, coachDietPlanSchema);
    const relationship = await prisma.coachClientRelationship.findFirst({
      where: {
        coachUserId: auth.user.userId,
        clientUserId: input.clientUserId,
        status: "active",
        clientConsent: true,
        accessNutrition: true,
      },
    });
    if (!relationship) return NextResponse.json({ error: "Active coach-client nutrition consent is required" }, { status: 403 });
    const plan = await prisma.coachDietPlan.create({
      data: {
        coachUserId: auth.user.userId,
        clientUserId: input.clientUserId,
        title: input.title,
        startDate: new Date(input.startDate),
        endDate: new Date(input.endDate),
        caloriesTarget: input.caloriesTarget,
        proteinGTarget: input.proteinGTarget,
        carbsGTarget: input.carbsGTarget,
        fatGTarget: input.fatGTarget,
        completionThresholdPct: input.completionThresholdPct,
        notes: input.notes,
        durationLabel: input.durationLabel,
      },
      include: { client: { select: { userId: true, displayName: true, email: true } } },
    });
    return ok({ plan }, 201);
  } catch (error) {
    return fail(error);
  }
}
