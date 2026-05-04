import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok } from "@/lib/api";
import { ensureCoachWorkoutAccess } from "@/lib/assigned-workouts";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { coachReportUpdateSchema } from "@/lib/validators";

const includeReport = {
  client: { select: { userId: true, displayName: true, username: true, email: true, subscriptionStatus: true } },
};

async function findReport(coachUserId: string, reportId: string) {
  return prisma.coachReport.findFirst({ where: { coachUserId, reportId }, include: includeReport });
}

export async function GET(request: NextRequest, context: { params: Promise<{ reportId: string }> }) {
  const auth = await guard(request, "coach:view_client_logs");
  if ("error" in auth) return auth.error;
  const { reportId } = await context.params;
  const report = await findReport(auth.user.userId, reportId);
  if (!report) return NextResponse.json({ error: "Report not found" }, { status: 404 });
  return ok({ report });
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ reportId: string }> }) {
  try {
    const auth = await guard(request, "coach:view_client_logs");
    if ("error" in auth) return auth.error;
    const { reportId } = await context.params;
    const existing = await findReport(auth.user.userId, reportId);
    if (!existing) return NextResponse.json({ error: "Report not found" }, { status: 404 });
    const input = coachReportUpdateSchema.parse(await request.json().catch(() => ({})));
    const clientUserId = input.clientUserId ?? existing.clientUserId;
    const allowed = await ensureCoachWorkoutAccess(auth.user.userId, clientUserId);
    if (!allowed) return NextResponse.json({ error: "Active coach-client workout consent is required" }, { status: 403 });
    const report = await prisma.coachReport.update({
      where: { reportId },
      data: {
        clientUserId,
        title: input.title,
        reportType: input.reportType,
        summary: input.summary,
        startDate: input.startDate ? new Date(input.startDate) : undefined,
        endDate: input.endDate ? new Date(input.endDate) : undefined,
        data: input.data as any,
      },
      include: includeReport,
    });
    return ok({ report });
  } catch (error) {
    return fail(error);
  }
}
