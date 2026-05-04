export type AccessSession = {
  userId: string;
  email: string;
  roles?: string[];
  permissions?: string[];
  subscriptionStatus?: string;
  onboardingCompleted?: boolean;
};

export type AppRouteAccess = {
  href: string;
  label: string;
  permission?: string;
  authOnly?: boolean;
  visibleForRoles?: string[];
  hideForRoles?: string[];
};

export const protectedRouteAccess: AppRouteAccess[] = [
  { href: "/dashboard", label: "Dashboard", authOnly: true },
  { href: "/nutrition", label: "Nutrition", permission: "nutrition:view_history" },
  { href: "/profile", label: "Profile", authOnly: true },
  { href: "/onboarding", label: "Onboarding", authOnly: true },
  { href: "/training/session", label: "Workout Session", permission: "workout:log_session" },
  { href: "/training/sessions", label: "Workout Sessions", permission: "workout:log_session" },
  { href: "/training", label: "Training", permission: "workout:access_basic" },
  { href: "/assigned-exercises", label: "Assigned Exercises", authOnly: true },
  { href: "/assigned-diet", label: "Assigned Diet", authOnly: true },
  { href: "/payment", label: "Payment", authOnly: true },
  { href: "/analytics", label: "Analytics", permission: "workout:view_analytics" },
  { href: "/coach", label: "Coach", authOnly: true },
  { href: "/admin", label: "Admin", permission: "admin:view_all_users" },
  { href: "/schema", label: "Schema", permission: "admin:view_all_users" },
];

export const appNavItems: AppRouteAccess[] = [
  { href: "/dashboard", label: "Dashboard", permission: "workout:access_basic" },
  { href: "/nutrition", label: "Nutrition", permission: "nutrition:view_history" },
  { href: "/training", label: "Training", permission: "workout:access_basic" },
  { href: "/profile", label: "Profile", authOnly: true, hideForRoles: ["admin", "coach"] },
  { href: "/assigned-exercises", label: "Assigned Exercises", authOnly: true, hideForRoles: ["admin", "coach"] },
  { href: "/assigned-diet", label: "Assigned Diet", authOnly: true, hideForRoles: ["admin", "coach"] },
  { href: "/analytics", label: "Analytics", permission: "workout:view_analytics" },
  { href: "/coach", label: "Coach", authOnly: true, visibleForRoles: ["coach"] },
  { href: "/coach/profile", label: "Coach Profile", authOnly: true, visibleForRoles: ["coach"] },
  { href: "/admin", label: "Admin", permission: "admin:view_all_users" },
  { href: "/admin/users", label: "Users", permission: "admin:view_all_users", visibleForRoles: ["admin"] },
  { href: "/admin/roles", label: "Roles", permission: "admin:view_all_users", visibleForRoles: ["admin"] },
  { href: "/admin/permissions", label: "Permissions", permission: "admin:view_all_users", visibleForRoles: ["admin"] },
  { href: "/admin/foods", label: "Foods", permission: "admin:view_all_users", visibleForRoles: ["admin"] },
  { href: "/admin/exercises", label: "Exercises", permission: "admin:view_all_users", visibleForRoles: ["admin"] },
  { href: "/admin/subscriptions", label: "Subscriptions", permission: "admin:view_all_users", visibleForRoles: ["admin"] },
  { href: "/admin/analytics", label: "Admin Analytics", permission: "admin:view_all_users", visibleForRoles: ["admin"] },
  { href: "/admin/profile", label: "Admin Profile", authOnly: true, visibleForRoles: ["admin"] },
  { href: "/schema", label: "Schema", permission: "admin:view_all_users" },
];

export function hasPermission(session: AccessSession | null | undefined, permission?: string) {
  if (!permission) return Boolean(session);
  return Boolean(session?.permissions?.includes(permission));
}

export function routeAccessForPath(pathname: string) {
  return protectedRouteAccess
    .filter((route) => pathname === route.href || pathname.startsWith(`${route.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

export function visibleNavItems(session: AccessSession | null | undefined) {
  const roles = session?.roles ?? [];
  return appNavItems.filter((item) => {
    if (!hasPermission(session, item.permission)) return false;
    if (item.visibleForRoles?.length && !item.visibleForRoles.some((role) => roles.includes(role))) return false;
    if (item.hideForRoles?.some((role) => roles.includes(role))) return false;
    return true;
  });
}
