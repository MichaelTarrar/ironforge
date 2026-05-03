import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, ok, parseJson } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { applySubscriptionAndRoles } from "@/lib/subscriptions";

const schema = z.object({ roleNames: z.array(z.string()).min(1) });

export async function PATCH(request: NextRequest, context: { params: Promise<{ userId: string }> }) {
  try {
    const auth = await guard(request, "admin:assign_roles");
    if ("error" in auth) return auth.error;
    const { userId } = await context.params;
    const input = await parseJson(request, schema);
    const user = await prisma.user.findUnique({
      where: { userId },
      include: { subscriptions: { where: { status: "active" }, include: { plan: true }, take: 1 } },
    });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
    const planKey = user.subscriptions[0]?.plan.planKey ?? "free";
    let roles;
    try {
      ({ roles } = await applySubscriptionAndRoles({
        userId,
        planKey,
        roleNames: input.roleNames,
        assignedBy: auth.user.userId,
      }));
    } catch (error) {
      return NextResponse.json({ error: (error as Error).message }, { status: 422 });
    }
    return ok({ userId, roles });
  } catch (error) {
    return fail(error);
  }
}
