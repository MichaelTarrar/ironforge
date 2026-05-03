import type { NextRequest } from "next/server";
import { ok } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "coach:manage_clients");
  if ("error" in auth) return auth.error;
  const clients = await prisma.coachClientRelationship.findMany({
    where: { coachUserId: auth.user.userId },
    include: { client: { include: { athleteProfile: true } } },
    orderBy: { startedAt: "desc" },
  });
  return ok({ clients });
}
