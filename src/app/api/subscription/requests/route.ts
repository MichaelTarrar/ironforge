import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok } from "@/lib/api";
import { authenticate } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const auth = await authenticate(request);
  if ("error" in auth) return auth.error;
  const requests = await prisma.subscriptionApprovalRequest.findMany({
    where: { userId: auth.user.userId },
    orderBy: { requestedAt: "desc" },
    take: 10,
  });
  return ok({ requests });
}

export async function POST(request: NextRequest) {
  try {
    const auth = await authenticate(request);
    if ("error" in auth) return auth.error;
    return NextResponse.json({ error: "Self-service subscription requests are disabled. Use account creation or administrator plan assignment." }, { status: 410 });
  } catch (error) {
    return fail(error);
  }
}
