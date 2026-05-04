import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { authenticate } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { subscriptionRequestSchema } from "@/lib/validators";

function cardBrandFromNumber(cardNumber: string) {
  const digits = cardNumber.replace(/\s/g, "");
  if (digits.startsWith("4")) return "Visa";
  if (/^5[1-5]/.test(digits)) return "Mastercard";
  if (/^(222[1-9]|22[3-9]|2[3-6]|27[01]|2720)/.test(digits)) return "Mastercard";
  if (/^3[47]/.test(digits)) return "Amex";
  if (/^(6011|65|64[4-9])/.test(digits)) return "Discover";
  return "Card";
}

function paymentLabel(paymentMethod: "card" | "paypal" | "bank_transfer", cardNumber: string, cardBrand?: string) {
  if (paymentMethod === "paypal") return "PayPal";
  if (paymentMethod === "bank_transfer") return "Bank transfer";
  return cardBrand || cardBrandFromNumber(cardNumber);
}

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
    const input = await parseJson(request, subscriptionRequestSchema);
    const plan = await prisma.subscriptionPlan.findUnique({ where: { planKey: input.planKey } });
    if (!plan || !plan.isActive) return NextResponse.json({ error: "Subscription plan is unavailable" }, { status: 422 });

    const cardNumber = input.cardNumber ?? "";
    const paymentMethod = input.paymentMethod;
    const data = {
      userId: auth.user.userId,
      planKey: input.planKey,
      cardName: input.cardName,
      cardBrand: paymentLabel(paymentMethod, cardNumber, input.cardBrand),
      cardLast4: paymentMethod === "card" ? cardNumber.slice(-4) : "manual",
      billingEmail: input.billingEmail ?? auth.user.email,
      amountCents: plan.monthlyPriceCents,
      requestedAt: new Date(),
    };
    const existingPending = await prisma.subscriptionApprovalRequest.findFirst({
      where: {
        userId: auth.user.userId,
        planKey: input.planKey,
        status: "pending",
      },
      orderBy: { requestedAt: "desc" },
    });
    const requestRecord = existingPending
      ? await prisma.subscriptionApprovalRequest.update({
          where: { requestId: existingPending.requestId },
          data,
        })
      : await prisma.subscriptionApprovalRequest.create({ data });
    return ok({ request: requestRecord }, existingPending ? 200 : 201);
  } catch (error) {
    return fail(error);
  }
}
