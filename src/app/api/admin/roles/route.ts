import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { fail, ok, parseJson } from "@/lib/api";
import { guard } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

const roleSchema = z.object({
  roleName: z.string().min(2).max(60),
  description: z.string().max(300).optional(),
  isSystemRole: z.boolean().default(false),
  permissionKeys: z.array(z.string()).optional(),
});

export async function GET(request: NextRequest) {
  const auth = await guard(request, "admin:view_all_users");
  if ("error" in auth) return auth.error;
  const roles = await prisma.role.findMany({
    include: { rolePermissions: { include: { permission: true } }, _count: { select: { userRoles: true } } },
    orderBy: { roleName: "asc" },
  });
  const permissions = await prisma.permission.findMany({ orderBy: [{ resource: "asc" }, { action: "asc" }] });
  return ok({ roles, permissions });
}

export async function POST(request: NextRequest) {
  try {
    const auth = await guard(request, "admin:assign_roles");
    if ("error" in auth) return auth.error;
    const input = await parseJson(request, roleSchema);
    const existing = await prisma.role.findUnique({ where: { roleName: input.roleName } });
    if (existing) return NextResponse.json({ error: "Role name already exists" }, { status: 409 });
    const permissions = input.permissionKeys?.length
      ? await prisma.permission.findMany({ where: { permissionKey: { in: input.permissionKeys } } })
      : [];
    const role = await prisma.role.create({
      data: {
        roleName: input.roleName,
        description: input.description,
        isSystemRole: input.isSystemRole,
        rolePermissions: { create: permissions.map((permission) => ({ permissionId: permission.permissionId })) },
      },
      include: { rolePermissions: { include: { permission: true } } },
    });
    return ok({ role }, 201);
  } catch (error) {
    return fail(error);
  }
}
