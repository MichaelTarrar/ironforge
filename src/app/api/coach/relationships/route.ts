import type { NextRequest } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { relationshipSchema } from "@/lib/validators";

export async function POST(request: NextRequest) {
  try {
    const auth = await guard(request, "coach:manage_clients");
    if ("error" in auth) return auth.error;
    const parsed = await parseJson(request, relationshipSchema);
    const input = {
      ...parsed,
      contractStartDate: parsed.contractStartDate ? new Date(parsed.contractStartDate) : undefined,
      contractEndDate: parsed.contractEndDate ? new Date(parsed.contractEndDate) : undefined,
    };
    const relationship = await prisma.coachClientRelationship.upsert({
      where: { coachUserId_clientUserId: { coachUserId: auth.user.userId, clientUserId: input.clientUserId } },
      update: { ...input, status: "active", endedAt: null },
      create: { ...input, coachUserId: auth.user.userId, status: "active" },
      include: { client: true },
    });
    return ok({ relationship }, 201);
  } catch (error) {
    return fail(error);
  }
}
