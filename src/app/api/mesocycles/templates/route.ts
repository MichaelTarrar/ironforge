import type { NextRequest } from "next/server";
import { ok } from "@/lib/api";
import { guard, resolveUserPermissions } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "workout:access_basic");
  if ("error" in auth) return auth.error;
  const permissions = await resolveUserPermissions(auth.user.userId);
  const templates = await prisma.mesocycleTemplate.findMany({
    where: {
      isPublic: true,
      ...(permissions.has("workout:access_premium") ? {} : { isPremium: false }),
    },
    include: {
      weeks: {
        orderBy: { weekNumber: "asc" },
        include: { dayTemplates: { orderBy: { dayNumber: "asc" }, include: { templateExercises: { include: { exercise: true }, orderBy: { sortOrder: "asc" } } } } },
      },
    },
    orderBy: [{ isRpOfficial: "desc" }, { name: "asc" }],
  });
  return ok({ templates });
}
