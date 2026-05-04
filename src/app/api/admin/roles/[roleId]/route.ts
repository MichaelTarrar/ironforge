import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, ok } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

const roleUpdateSchema = z.object({
  roleName: z.string().min(2).max(60).optional(),
  description: z.string().max(300).optional(),
  isSystemRole: z.boolean().optional(),
});

export async function GET(request: NextRequest, context: { params: Promise<{ roleId: string }> }) {
  const auth = await guard(request, "admin:view_all_users");
  if ("error" in auth) return auth.error;
  const { roleId } = await context.params;
  const role = await prisma.role.findUnique({
    where: { roleId: Number(roleId) },
    include: { rolePermissions: { include: { permission: true } }, userRoles: { include: { user: { select: { userId: true, displayName: true, email: true } } } } },
  });
  if (!role) return NextResponse.json({ error: "Role not found" }, { status: 404 });
  return ok({ role });
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ roleId: string }> }) {
  try {
    const auth = await guard(request, "admin:assign_roles");
    if ("error" in auth) return auth.error;
    const { roleId } = await context.params;
    const input = roleUpdateSchema.parse(await request.json().catch(() => ({})));
    const role = await prisma.role.update({
      where: { roleId: Number(roleId) },
      data: input,
      include: { rolePermissions: { include: { permission: true } } },
    });
    return ok({ role });
  } catch (error) {
    return fail(error);
  }
}
