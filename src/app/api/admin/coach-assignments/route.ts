import { ok, parseJson } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";
import { adminCoachAssignmentSchema } from "@/lib/validators";

export const GET = route("admin:view_all_users", async () => {
  const [coaches, clients, relationships] = await Promise.all([
    prisma.user.findMany({
      where: { isActive: true, userRoles: { some: { role: { roleName: "coach" } } } },
      select: { userId: true, displayName: true, username: true, email: true },
      orderBy: { displayName: "asc" },
    }),
    prisma.user.findMany({
      where: { isActive: true, userRoles: { some: { role: { roleName: "premium_user" } } } },
      select: { userId: true, displayName: true, username: true, email: true, subscriptionStatus: true },
      orderBy: { displayName: "asc" },
    }),
    prisma.coachClientRelationship.findMany({
      include: {
        coach: { select: { userId: true, displayName: true, username: true, email: true } },
        client: { select: { userId: true, displayName: true, username: true, email: true, subscriptionStatus: true } },
      },
      orderBy: { startedAt: "desc" },
    }),
  ]);
  return ok({ coaches, clients, relationships });
});

export const POST = route("admin:assign_roles", async ({ request }) => {
  const input = await parseJson(request, adminCoachAssignmentSchema);
  const [coach, client] = await Promise.all([
    prisma.user.findFirst({
      where: { userId: input.coachUserId, isActive: true, userRoles: { some: { role: { roleName: "coach" } } } },
    }),
    prisma.user.findFirst({
      where: { userId: input.clientUserId, isActive: true, userRoles: { some: { role: { roleName: "premium_user" } } } },
    }),
  ]);
  if (!coach) return problem("Selected coach is unavailable", 422);
  if (!client) return problem("Only premium users can be assigned to a coach", 422);

  const relationship = await prisma.coachClientRelationship.upsert({
    where: { coachUserId_clientUserId: { coachUserId: input.coachUserId, clientUserId: input.clientUserId } },
    update: {
      status: input.status,
      clientConsent: input.clientConsent,
      accessNutrition: input.accessNutrition,
      accessWorkouts: input.accessWorkouts,
      accessMetrics: input.accessMetrics,
      planDurationLabel: input.planDurationLabel,
      contractStartDate: input.contractStartDate ? new Date(input.contractStartDate) : undefined,
      contractEndDate: input.contractEndDate ? new Date(input.contractEndDate) : undefined,
      endedAt: input.status === "active" ? null : new Date(),
    },
    create: {
      coachUserId: input.coachUserId,
      clientUserId: input.clientUserId,
      status: input.status,
      clientConsent: input.clientConsent,
      accessNutrition: input.accessNutrition,
      accessWorkouts: input.accessWorkouts,
      accessMetrics: input.accessMetrics,
      planDurationLabel: input.planDurationLabel,
      contractStartDate: input.contractStartDate ? new Date(input.contractStartDate) : undefined,
      contractEndDate: input.contractEndDate ? new Date(input.contractEndDate) : undefined,
    },
    include: {
      coach: { select: { userId: true, displayName: true, username: true, email: true } },
      client: { select: { userId: true, displayName: true, username: true, email: true, subscriptionStatus: true } },
    },
  });
  return ok({ relationship }, 201);
});
