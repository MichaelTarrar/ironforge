import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { authenticate } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { subscriptionRequestSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  try {
    const auth = await authenticate(request);
    if ("error" in auth) return auth.error;
    const input = await parseJson(request, subscriptionRequestSchema);
    const pending = await prisma.subscriptionRequest.findFirst({
      where: { userId: auth.user.userId, status: "pending" },
    });
    if (pending) return NextResponse.json({ error: "You already have a pending subscription request" }, { status: 409 });
    const requestRecord = await prisma.subscriptionRequest.create({
      data: {
        userId: auth.user.userId,
        requestedPlan: input.requestedPlan,
        billingDuration: input.billingDuration,
        userMessage: input.userMessage,
      },
    });
    return ok({ request: requestRecord }, 201);
  } catch (error) {
    return fail(error);
  }
}
