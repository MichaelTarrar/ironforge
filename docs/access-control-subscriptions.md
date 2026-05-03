# Access Control And Subscription Context

This file explains where role access, subscription plans, and admin controls are applied.

## Core Files

- `prisma/schema.prisma`
  - `Role`, `Permission`, `UserRole`, and `RolePermission` define RBAC.
  - `SubscriptionPlan` defines the available plans.
  - `UserSubscription` stores active and historical user plan records.
  - `User.subscriptionStatus` and `User.subscriptionExpiresAt` are denormalized for fast display.

- `src/lib/permissions.ts`
  - `authenticate(request)` checks JWT.
  - `resolveUserPermissions(userId)` resolves role permissions.
  - `guard(request, permissionKey)` blocks protected operations.
  - `ensureOwnResourceOrCoachConsent(...)` handles ownership/coach-client consent.

- `src/proxy.ts`
  - Next.js route proxy that protects page routes before render.
  - Anonymous users visiting protected pages are redirected to `/login?next=...`.
  - Logged-in users without the route permission are redirected to `/dashboard?blocked=...`.
  - The proxy reads the httpOnly JWT cookie and verifies the HS256 signature with `JWT_SECRET`.

- `src/lib/access-control.ts`
  - Shared route permission map for proxy and sidebar visibility.
  - `visibleNavItems(session)` hides irrelevant sidebar routes.

- `src/lib/subscriptions.ts`
  - `planRoleAccess` maps each plan to allowed roles.
  - `allowedRolesForPlan(planKey)` returns UI/backend role choices.
  - `normalizeRolesForPlan(planKey, roleNames)` rejects roles outside the selected plan.
  - `applySubscriptionAndRoles(...)` replaces the active subscription, updates user subscription status, and rewrites `UserRole`.

## Plan Hierarchy

| Plan | Allowed Roles |
| --- | --- |
| `free` | `free_user` |
| `premium` | `free_user`, `premium_user` |
| `coach_pro` | `premium_user`, `coach` |
| `creator` | `free_user`, `content_creator` |
| `moderator` | `free_user`, `content_creator`, `moderator` |
| `admin_internal` | `admin` |

The admin can see all users and edit all user records, but the backend still prevents assigning roles that do not belong to the selected subscription plan.

## Admin User Management

- UI: `src/app/admin/page.tsx`
- List/create users: `src/app/api/admin/users/route.ts`
- Edit/delete users: `src/app/api/admin/users/[userId]/route.ts`
- Role-only patch: `src/app/api/admin/users/[userId]/roles/route.ts`

Admin operations:

- Create user with email, username, display name, password, plan, and roles.
- Edit user identity, password, active/onboarding flags, plan, and roles.
- Upgrade/downgrade subscription plan.
- Delete users except the currently authenticated admin.

## Registration Defaults

Public registration lives at `src/app/api/auth/register/route.ts`.

Registration creates:

- `User`
- default `AthleteProfile`
- default starter `NutritionTarget`
- active `free` `UserSubscription`
- `free_user` role

That means a newly registered free user has the correct plan, role, and starter target immediately.

## App-Layer RLS

This project enforces row-level access in the Next.js API layer rather than PostgreSQL RLS policies.

Rules:

- `src/proxy.ts` prevents unauthorized page rendering for `/dashboard`, `/nutrition`, `/training`, `/analytics`, `/coach`, `/admin`, and `/schema`.
- Admin-only routes require `admin:view_all_users` or `admin:assign_roles`.
- Personal data routes query by authenticated `userId`.
- Coach routes require both coach permissions and active consent flags.
- Subscription upgrades work by changing roles; the next login or `/api/auth/me` call resolves the new permissions from the database.
- `AppShell` calls `/api/auth/me` and hides navigation items that the user does not have permission to access.

If true PostgreSQL RLS is added later, mirror these same ownership, admin, and coach-consent rules at the database policy layer.

## Verified Route Behavior

- Anonymous `GET /admin` -> `307 /login?next=%2Fadmin`
- Premium user `GET /admin` -> `307 /dashboard?blocked=%2Fadmin`
- Admin user `GET /admin` -> `200`
