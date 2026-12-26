import { z } from "zod";
import { ok, parseJson } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";

const roleSchema = z.object({
  roleName: z.string().min(2).max(60),
  description: z.string().max(300).optional(),
  isSystemRole: z.boolean().default(false),
  permissionKeys: z.array(z.string()).optional(),
});

export const GET = route("admin:view_all_users", async () => {
  const roles = await prisma.role.findMany({
    include: { rolePermissions: { include: { permission: true } }, _count: { select: { userRoles: true } } },
    orderBy: { roleName: "asc" },
  });
  const permissions = await prisma.permission.findMany({ orderBy: [{ resource: "asc" }, { action: "asc" }] });
  return ok({ roles, permissions });
});

export const POST = route("admin:assign_roles", async ({ request }) => {
  const input = await parseJson(request, roleSchema);
  const existing = await prisma.role.findUnique({ where: { roleName: input.roleName } });
  if (existing) return problem("Role name already exists", 409);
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
});
