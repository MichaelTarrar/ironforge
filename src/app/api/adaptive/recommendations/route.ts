import type { NextRequest } from "next/server";
import { ok } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "adaptive:access_engine");
  if ("error" in auth) return auth.error;
  const recommendations = await prisma.algorithmAdjustment.findMany({
    where: { userId: auth.user.userId },
    include: { exercise: true, session: true },
    orderBy: { appliedAt: "desc" },
    take: 20,
  });
  return ok({ recommendations });
}
