import { z } from "zod";
import { ok, parseJson } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";

const schema = z.object({ permissionKeys: z.array(z.string()).default([]) });

export const PATCH = route<{ roleId: string }>("admin:assign_roles", async ({ request, params: { roleId } }) => {
  const role = await prisma.role.findUnique({ where: { roleId } });
  if (!role) return problem("Role not found", 404);
  const input = await parseJson(request, schema);
  const permissions = input.permissionKeys.length
    ? await prisma.permission.findMany({ where: { permissionKey: { in: input.permissionKeys } } })
    : [];
  await prisma.$transaction([
    prisma.rolePermission.deleteMany({ where: { roleId } }),
    ...(permissions.length
      ? [prisma.rolePermission.createMany({ data: permissions.map((permission) => ({ roleId, permissionId: permission.permissionId })) })]
      : []),
  ]);
  const updated = await prisma.role.findUnique({ where: { roleId }, include: { rolePermissions: { include: { permission: true } } } });
  return ok({ role: updated });
});
