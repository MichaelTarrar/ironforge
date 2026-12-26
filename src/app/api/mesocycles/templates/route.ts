import { ok } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { route } from "@/lib/route";

export const GET = route("workout:access_basic", async ({ me }) => {
  const templates = await prisma.mesocycleTemplate.findMany({
    where: {
      isPublic: true,
      ...(me.permissions.includes("workout:access_premium") ? {} : { isPremium: false }),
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
});
