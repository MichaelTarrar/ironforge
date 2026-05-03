import type { NextRequest } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { authenticate } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { subscriptionRequestSchema } from "@/lib/validators";

function cardBrandFromNumber(cardNumber: string) {
  const digits = cardNumber.replace(/\s/g, "");
  if (digits.startsWith("4")) return "Visa";
  if (/^5[1-5]/.test(digits)) return "Mastercard";
  if (/^3[47]/.test(digits)) return "Amex";
  return "Card";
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
    const cardNumber = input.cardNumber.replace(/\s/g, "");
    const requestRecord = await prisma.subscriptionApprovalRequest.create({
      data: {
        userId: auth.user.userId,
        planKey: input.planKey,
        cardName: input.cardName,
        cardBrand: input.cardBrand || cardBrandFromNumber(cardNumber),
        cardLast4: cardNumber.slice(-4),
        billingEmail: input.billingEmail ?? auth.user.email,
        amountCents: plan?.monthlyPriceCents ?? 1900,
      },
    });
    return ok({ request: requestRecord }, 201);
  } catch (error) {
    return fail(error);
  }
}
