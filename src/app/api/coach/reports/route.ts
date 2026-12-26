import { ok, parseJson } from "@/lib/api";
import { ensureCoachWorkoutAccess } from "@/lib/assigned-workouts";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { coachReportSchema } from "@/lib/validators";

const includeReport = {
  client: { select: { userId: true, displayName: true, username: true, email: true, subscriptionStatus: true } },
};

export const GET = route("coach:view_client_logs", async ({ request, me }) => {
  const clientUserId = request.nextUrl.searchParams.get("clientUserId") ?? undefined;
  const reports = await prisma.coachReport.findMany({
    where: { coachUserId: me.userId, ...(clientUserId ? { clientUserId } : {}) },
    include: includeReport,
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return ok({ reports });
});

export const POST = route("coach:view_client_logs", async ({ request, me }) => {
  const input = await parseJson(request, coachReportSchema);
  const allowed = await ensureCoachWorkoutAccess(me.userId, input.clientUserId);
  if (!allowed) return problem("Active coach-client workout consent is required", 403);
  const report = await prisma.coachReport.create({
    data: {
      coachUserId: me.userId,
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
});
