import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { ok } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest, context: { params: Promise<{ clientUserId: string }> }) {
  const auth = await guard(request, "coach:view_client_logs");
  if ("error" in auth) return auth.error;
  const { clientUserId } = await context.params;
  const relationship = await prisma.coachClientRelationship.findFirst({
    where: { coachUserId: auth.user.userId, clientUserId, status: "active", clientConsent: true, accessNutrition: true },
  });
  if (!relationship) return NextResponse.json({ error: "Client nutrition consent is required" }, { status: 403 });
  const plans = await prisma.coachDietPlan.findMany({
    where: { coachUserId: auth.user.userId, clientUserId },
    include: {
      completions: { orderBy: { logDate: "desc" }, take: 14 },
      client: { select: { userId: true, displayName: true, email: true } },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });
  return ok({ plans, activePlan: plans.find((plan) => plan.status === "active") ?? null });
}
