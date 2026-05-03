import type { NextRequest } from "next/server";
import { ok } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "workout:log_session");
  if ("error" in auth) return auth.error;
  const sessions = await prisma.workoutSession.findMany({
    where: { userId: auth.user.userId },
    include: { sets: { include: { exercise: true } }, template: true, dayTemplate: true },
    orderBy: { startedAt: "desc" },
    take: 30,
  });
  return ok({ sessions });
}
