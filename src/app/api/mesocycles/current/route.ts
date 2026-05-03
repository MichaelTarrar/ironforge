import type { NextRequest } from "next/server";
import { ok } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "workout:access_basic");
  if ("error" in auth) return auth.error;
  const mesocycle = await prisma.userMesocycle.findFirst({
    where: { userId: auth.user.userId, status: "active" },
    include: { template: true, volumes: { orderBy: [{ weekNumber: "asc" }, { muscleGroup: "asc" }] } },
    orderBy: { startDate: "desc" },
  });
  return ok({ mesocycle });
}
