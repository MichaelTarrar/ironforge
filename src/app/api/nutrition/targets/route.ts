import type { NextRequest } from "next/server";
import { fail, ok, parseJson } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { targetSchema } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const auth = await guard(request, "nutrition:view_history");
  if ("error" in auth) return auth.error;
  const targets = await prisma.nutritionTarget.findMany({
    where: { userId: auth.user.userId },
    orderBy: { effectiveDate: "desc" },
    take: 10,
  });
  return ok({ targets });
}

export async function POST(request: NextRequest) {
  try {
    const auth = await guard(request, "nutrition:set_targets");
    if ("error" in auth) return auth.error;
    const parsed = await parseJson(request, targetSchema);
    const input = { ...parsed, effectiveDate: new Date(parsed.effectiveDate) };
    const target = await prisma.nutritionTarget.upsert({
      where: { userId_effectiveDate: { userId: auth.user.userId, effectiveDate: input.effectiveDate } },
      update: input,
      create: { ...input, userId: auth.user.userId },
    });
    return ok({ target }, 201);
  } catch (error) {
    return fail(error);
  }
}
