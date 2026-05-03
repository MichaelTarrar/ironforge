import type { NextRequest } from "next/server";
import { z } from "zod";
import { fail, ok, parseJson } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

const schema = z.object({ roleNames: z.array(z.string()).min(1) });

export async function PATCH(request: NextRequest, context: { params: Promise<{ userId: string }> }) {
  try {
    const auth = await guard(request, "admin:assign_roles");
    if ("error" in auth) return auth.error;
    const { userId } = await context.params;
    const input = await parseJson(request, schema);
    const roles = await prisma.role.findMany({ where: { roleName: { in: input.roleNames } } });
    await prisma.userRole.deleteMany({ where: { userId } });
    await prisma.userRole.createMany({
      data: roles.map((role) => ({ userId, roleId: role.roleId, assignedBy: auth.user.userId })),
    });
    return ok({ userId, roles });
  } catch (error) {
    return fail(error);
  }
}
