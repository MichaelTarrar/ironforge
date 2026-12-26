import { prisma } from "./prisma";

export function hasManagementRole(roleNames: string[]) {
  return roleNames.includes("admin") || roleNames.includes("coach");
}

export function canManageFoods(me: { permissions: string[] }) {
  return me.permissions.includes("admin:manage_food_db") || me.permissions.includes("mod:approve_food");
}

const accessFlags = { nutrition: "accessNutrition", workouts: "accessWorkouts", metrics: "accessMetrics" } as const;

/** People can see their own data. Coaches need an active relationship with consent for that kind of data. */
export async function canView(viewerId: string, ownerId: string, access: keyof typeof accessFlags) {
  if (viewerId === ownerId) return true;
  const relationship = await prisma.coachClientRelationship.findFirst({
    where: { coachUserId: viewerId, clientUserId: ownerId, status: "active", clientConsent: true, [accessFlags[access]]: true },
    select: { relationshipId: true },
  });
  return Boolean(relationship);
}
