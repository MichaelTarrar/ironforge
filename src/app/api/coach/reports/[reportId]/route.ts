import { ok, parseJson } from "@/lib/api";
import { ensureCoachWorkoutAccess } from "@/lib/assigned-workouts";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { coachReportUpdateSchema } from "@/lib/validators";

const includeReport = {
  client: { select: { userId: true, displayName: true, username: true, email: true, subscriptionStatus: true } },
};

async function findReport(coachUserId: string, reportId: string) {
  return prisma.coachReport.findFirst({ where: { coachUserId, reportId }, include: includeReport });
}

export const GET = route<{ reportId: string }>("coach:view_client_logs", async ({ me, params: { reportId } }) => {
  const report = await findReport(me.userId, reportId);
  if (!report) return problem("Report not found", 404);
  return ok({ report });
});

export const PATCH = route<{ reportId: string }>("coach:view_client_logs", async ({ request, me, params: { reportId } }) => {
  const existing = await findReport(me.userId, reportId);
  if (!existing) return problem("Report not found", 404);
  const input = await parseJson(request, coachReportUpdateSchema);
  const clientUserId = input.clientUserId ?? existing.clientUserId;
  const allowed = await ensureCoachWorkoutAccess(me.userId, clientUserId);
  if (!allowed) return problem("Active coach-client workout consent is required", 403);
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
});
