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

export function primaryRole(roles: string[] | undefined = []) {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("coach")) return "coach";
  if (roles.includes("premium_user")) return "premium_user";
  if (roles.includes("free_user")) return "free_user";
  return roles[0] ?? "user";
}

export function roleHomePath(session: AccessSession | null | undefined) {
  const role = primaryRole(session?.roles);
  if (role === "admin") return "/admin";
  if (role === "coach") return "/coach";
  return "/dashboard";
}

export function isManagementRole(session: AccessSession | null | undefined) {
  const role = primaryRole(session?.roles);
  return role === "admin" || role === "coach";
}

export function isAthleteRole(session: AccessSession | null | undefined) {
  return !isManagementRole(session);
}

export const protectedRouteAccess: AppRouteAccess[] = [
  { href: "/dashboard", label: "Dashboard", authOnly: true },
  { href: "/nutrition", label: "Nutrition", permission: "nutrition:view_history" },
  { href: "/profile", label: "Profile", authOnly: true },
  { href: "/profile/subscription", label: "Subscription", authOnly: true },
  { href: "/onboarding", label: "Onboarding", authOnly: true },
  { href: "/training/session", label: "Workout Session", permission: "workout:log_session" },
  { href: "/training/sessions", label: "Workout Sessions", permission: "workout:log_session" },
  { href: "/training", label: "Training", permission: "workout:access_basic" },
  { href: "/training/assigned", label: "Assigned Training", permission: "workout:log_session" },
  { href: "/assigned-exercises", label: "Assigned Exercises", authOnly: true },
  { href: "/assigned-diet", label: "Assigned Diet", authOnly: true },
  { href: "/analytics", label: "Analytics", authOnly: true },
  { href: "/coach", label: "Coach", permission: "coach:manage_clients" },
  { href: "/admin", label: "Admin", permission: "admin:view_all_users" },
  { href: "/schema", label: "Schema", permission: "admin:view_all_users" },
];

export const appNavItems: AppRouteAccess[] = [
  // Athlete workspace
  { href: "/dashboard", label: "Dashboard", permission: "workout:access_basic" },
  { href: "/profile", label: "Profile", authOnly: true, hideForRoles: ["admin", "coach"] },
  { href: "/nutrition", label: "Nutrition", permission: "nutrition:view_history" },
  { href: "/training", label: "Training", permission: "workout:access_basic" },
  { href: "/training/assigned", label: "Assigned Training", permission: "workout:log_session", hideForRoles: ["admin", "coach"] },
  { href: "/assigned-diet", label: "Assigned Diet", authOnly: true, hideForRoles: ["admin", "coach"] },
  { href: "/analytics", label: "Analytics", authOnly: true, hideForRoles: ["admin", "coach"] },
  { href: "/profile/subscription", label: "Subscription", authOnly: true, hideForRoles: ["admin", "coach"] },

  // Coach workspace
  { href: "/coach", label: "Coach Dashboard", permission: "coach:manage_clients", visibleForRoles: ["coach"] },
  { href: "/coach/clients", label: "Clients", permission: "coach:manage_clients", visibleForRoles: ["coach"] },
  { href: "/coach/diet-plans", label: "Diet Plans", permission: "coach:assign_programs", visibleForRoles: ["coach"] },
  { href: "/coach/workout-plans", label: "Workout Plans", permission: "coach:assign_programs", visibleForRoles: ["coach"] },
  { href: "/coach/reports", label: "Reports", permission: "coach:view_client_logs", visibleForRoles: ["coach"] },
  { href: "/coach/notes", label: "Notes", permission: "coach:manage_clients", visibleForRoles: ["coach"] },
  { href: "/coach/profile", label: "Coach Profile", authOnly: true, visibleForRoles: ["coach"] },

  // Admin workspace
  { href: "/admin", label: "Admin Dashboard", permission: "admin:view_all_users", visibleForRoles: ["admin"] },
  { href: "/admin/users", label: "Users", permission: "admin:view_all_users", visibleForRoles: ["admin"] },
  { href: "/admin/roles", label: "Roles", permission: "admin:view_all_users", visibleForRoles: ["admin"] },
  { href: "/admin/permissions", label: "Permissions", permission: "admin:view_all_users", visibleForRoles: ["admin"] },
  { href: "/admin/foods", label: "Foods", permission: "admin:view_all_users", visibleForRoles: ["admin"] },
  { href: "/admin/exercises", label: "Exercises", permission: "admin:view_all_users", visibleForRoles: ["admin"] },
  { href: "/admin/subscriptions", label: "Subscriptions", permission: "admin:view_all_users", visibleForRoles: ["admin"] },
  { href: "/admin/analytics", label: "Analytics", permission: "admin:view_all_users", visibleForRoles: ["admin"] },
  { href: "/admin/schema", label: "Schema/System", permission: "admin:view_all_users", visibleForRoles: ["admin"] },
  { href: "/admin/profile", label: "Admin Profile", authOnly: true, visibleForRoles: ["admin"] },
  { href: "/", label: "Platform Home", authOnly: true },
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
