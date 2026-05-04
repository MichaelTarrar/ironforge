import type { NextRequest } from "next/server";
import { ok } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "workout:access_basic");
  if ("error" in auth) return auth.error;
  const mesocycles = await prisma.userMesocycle.findMany({
    where: { userId: auth.user.userId },
    include: { template: true, volumes: { orderBy: [{ weekNumber: "asc" }, { muscleGroup: "asc" }] } },
    orderBy: [{ status: "asc" }, { startDate: "desc" }],
  });
  return ok({
    current: mesocycles.filter((item) => item.status === "active"),
    paused: mesocycles.filter((item) => item.status === "paused"),
    completed: mesocycles.filter((item) => item.status === "completed"),
    cancelled: mesocycles.filter((item) => item.status === "cancelled"),
    archived: mesocycles.filter((item) => item.status === "archived"),
    mesocycles,
  });
}
