import type { NextRequest } from "next/server";
import { ok } from "@/lib/api";
import { authenticate } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await authenticate(request);
  if ("error" in auth) return auth.error;
  const requests = await prisma.subscriptionRequest.findMany({
    where: { userId: auth.user.userId },
    orderBy: { createdAt: "desc" },
  });
  return ok({ requests });
}
