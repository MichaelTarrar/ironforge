import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { ensureCoachWorkoutAccess } from "@/lib/assigned-workouts";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { coachReportSchema } from "@/lib/validators";

const includeReport = {
  client: { select: { userId: true, displayName: true, username: true, email: true, subscriptionStatus: true } },
};

export async function GET(request: NextRequest) {
  const auth = await guard(request, "coach:view_client_logs");
  if ("error" in auth) return auth.error;
  const clientUserId = request.nextUrl.searchParams.get("clientUserId") ?? undefined;
  const reports = await prisma.coachReport.findMany({
    where: { coachUserId: auth.user.userId, ...(clientUserId ? { clientUserId } : {}) },
    include: includeReport,
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return ok({ reports });
}

export async function POST(request: NextRequest) {
  try {
    const auth = await guard(request, "coach:view_client_logs");
    if ("error" in auth) return auth.error;
    const input = await parseJson(request, coachReportSchema);
    const allowed = await ensureCoachWorkoutAccess(auth.user.userId, input.clientUserId);
    if (!allowed) return NextResponse.json({ error: "Active coach-client workout consent is required" }, { status: 403 });
    const report = await prisma.coachReport.create({
      data: {
        coachUserId: auth.user.userId,
        clientUserId: input.clientUserId,
        title: input.title,
        reportType: input.reportType,
        summary: input.summary,
        startDate: new Date(input.startDate),
        endDate: new Date(input.endDate),
        data: input.data as any,
      },
      include: includeReport,
    });
    return ok({ report }, 201);
  } catch (error) {
    return fail(error);
  }
}
