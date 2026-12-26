import { z } from "zod";
import { ok, parseJson } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { problem, route } from "@/lib/route";

const roleUpdateSchema = z.object({
  roleName: z.string().min(2).max(60).optional(),
  description: z.string().max(300).optional(),
  isSystemRole: z.boolean().optional(),
});

export const GET = route<{ roleId: string }>("admin:view_all_users", async ({ params: { roleId } }) => {
  const role = await prisma.role.findUnique({
    where: { roleId },
    include: { rolePermissions: { include: { permission: true } }, userRoles: { include: { user: { select: { userId: true, displayName: true, email: true } } } } },
  });
  if (!role) return problem("Role not found", 404);
  return ok({ role });
});

export const PATCH = route<{ roleId: string }>("admin:assign_roles", async ({ request, params: { roleId } }) => {
  const input = await parseJson(request, roleUpdateSchema);
  const role = await prisma.role.update({
    where: { roleId },
    data: input,
    include: { rolePermissions: { include: { permission: true } } },
  });
  return ok({ role });
});
