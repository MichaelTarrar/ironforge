import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, ok, parseJson } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

const schema = z.object({ permissionKeys: z.array(z.string()).default([]) });

export async function PATCH(request: NextRequest, context: { params: Promise<{ roleId: string }> }) {
  try {
    const auth = await guard(request, "admin:assign_roles");
    if ("error" in auth) return auth.error;
    const { roleId } = await context.params;
    const numericRoleId = Number(roleId);
    const role = await prisma.role.findUnique({ where: { roleId: numericRoleId } });
    if (!role) return NextResponse.json({ error: "Role not found" }, { status: 404 });
    const input = await parseJson(request, schema);
    const permissions = input.permissionKeys.length
      ? await prisma.permission.findMany({ where: { permissionKey: { in: input.permissionKeys } } })
      : [];
    await prisma.$transaction([
      prisma.rolePermission.deleteMany({ where: { roleId: numericRoleId } }),
      ...(permissions.length
        ? [prisma.rolePermission.createMany({ data: permissions.map((permission) => ({ roleId: numericRoleId, permissionId: permission.permissionId })) })]
        : []),
    ]);
    const updated = await prisma.role.findUnique({ where: { roleId: numericRoleId }, include: { rolePermissions: { include: { permission: true } } } });
    return ok({ role: updated });
  } catch (error) {
    return fail(error);
  }
}
