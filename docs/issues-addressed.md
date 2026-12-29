# Iron Design Product Correctness Fixes

This document explains what was broken, how it was fixed, what changed afterward, and exactly how to test each workflow.

## Demo Accounts

- Free user: `demo@ironforge.dev` / `Password123!`
- Premium user: `premium@ironforge.dev` / `Password123!`
- Coach: `coach@ironforge.dev` / `Password123!`
- Admin: `admin@ironforge.dev` / `Password123!`

## Verification Commands

- `npm install`
- `npx prisma generate`
- `npx prisma db push`
- `npm run db:seed`
- `npm run build`

Expected:

- Prisma client generation passes.
- `prisma db push` reports the database is in sync.
- Seed completes.
- `npm run build` passes with no TypeScript or Next.js errors.

Seed warning:

- `npm run db:seed` is destructive.
- It deletes and recreates demo data.
- Do not run seed after real users exist.

## 1. Strict Role Separation

### What Was Happening Before

- Coach and admin accounts still inherited personal athlete permissions.
- Coach/admin users could manually visit athlete routes like `/dashboard`, `/nutrition`, `/training`, and `/analytics`.
- Coach/admin sidebars could expose athlete-style navigation.
- Coach/admin seed accounts had personal nutrition, workouts, mesocycles, weight trends, and PR data.
- This created hybrid behavior where management roles looked like athletes with extra tools.

### How It Was Fixed

- Added strict role helpers in `src/lib/access-control.ts`:
  - `primaryRole`
  - `roleHomePath`
  - `isManagementRole`
  - `isAthleteRole`
- Updated `src/proxy.ts` to redirect management users away from athlete workspaces.
- Updated sidebar rendering in `src/components/app-shell.tsx`.
- Updated seeded role permissions so:
  - Coach gets coach/client-management permissions only.
  - Admin gets platform/admin permissions only.
  - Coach/admin no longer receive athlete workout/nutrition permissions.
- Updated `prisma/seed.ts` so coach/admin demo accounts are no longer seeded with personal athlete dashboard data.

### Routes To Test

- Athlete routes:
  - `/dashboard`
  - `/profile`
  - `/nutrition`
  - `/training`
  - `/analytics`
  - `/assigned-diet`
  - `/assigned-exercises`
- Coach routes:
  - `/coach`
  - `/coach/clients`
  - `/coach/clients/[clientUserId]`
  - `/coach/diet-plans`
  - `/coach/workout-plans`
  - `/coach/reports`
  - `/coach/notes`
  - `/coach/profile`
- Admin routes:
  - `/admin`
  - `/admin/users`
  - `/admin/roles`
  - `/admin/permissions`
  - `/admin/foods`
  - `/admin/exercises`
  - `/admin/subscriptions`
  - `/admin/analytics`
  - `/admin/schema`
  - `/admin/profile`

### How To Test

- Login as `premium@ironforge.dev`.
- Visit `/dashboard`, `/nutrition`, `/training`, and `/analytics`.
- Confirm these athlete routes load.
- Visit `/coach`.
- Expected redirect: `/dashboard?blocked=/coach` or athlete dashboard.
- Visit `/admin`.
- Expected redirect: `/dashboard?blocked=/admin` or athlete dashboard.
- Logout.
- Login as `coach@ironforge.dev`.
- Visit `/coach`.
- Confirm coach dashboard loads.
- Manually visit `/dashboard`.
- Expected redirect: `/coach`.
- Manually visit `/nutrition`, `/training`, or `/analytics`.
- Expected redirect: `/coach`.
- Manually visit `/admin`.
- Expected redirect: `/coach?blocked=admin`.
- Logout.
- Login as `admin@ironforge.dev`.
- Visit `/admin`.
- Confirm admin dashboard loads.
- Manually visit `/dashboard`.
- Expected redirect: `/admin`.
- Manually visit `/coach`.
- Expected redirect: `/admin?blocked=coach`.

### Expected After Fix

- Normal/premium users use personal fitness tracking.
- Coaches only manage clients.
- Admins only manage platform operations.
- Coach/admin primary dashboards show no personal calories, macros, mesocycles, workouts, weight trends, food logs, or body metrics.

## 2. Sidebar And Navigation Hierarchy

### What Was Happening Before

- Sidebar ordering was inconsistent.
- Coach/admin navigation mixed in athlete links.
- Public platform navigation was not always obvious after login.

### How It Was Fixed

- Rebuilt `appNavItems` in `src/lib/access-control.ts`.
- Updated `visibleNavItems` behavior through role-aware metadata.
- Updated icons in `src/components/app-shell.tsx`.
- Kept a stable `Platform Home` link in the logged-in sidebar.

### Routes To Test

- User sidebar:
  - `/dashboard`
  - `/profile`
  - `/nutrition`
  - `/training`
  - `/analytics`
  - `/assigned-diet`
  - `/`
- Coach sidebar:
  - `/coach`
  - `/coach/clients`
  - `/coach/diet-plans`
  - `/coach/workout-plans`
  - `/coach/reports`
  - `/coach/notes`
  - `/coach/profile`
  - `/`
- Admin sidebar:
  - `/admin`
  - `/admin/users`
  - `/admin/roles`
  - `/admin/permissions`
  - `/admin/foods`
  - `/admin/exercises`
  - `/admin/subscriptions`
  - `/admin/analytics`
  - `/admin/schema`
  - `/admin/profile`
  - `/`

### How To Test

- Login as `premium@ironforge.dev`.
- Confirm sidebar order:
  - Dashboard
  - Profile
  - Nutrition
  - Training
  - Analytics
  - Assigned Plan
  - Platform Home
- Login as `coach@ironforge.dev`.
- Confirm no athlete links appear in the coach sidebar.
- Login as `admin@ironforge.dev`.
- Confirm no athlete links appear in the admin sidebar.

### Expected After Fix

- Sidebar is role-specific.
- Coach/admin sidebars are management-only.
- Public platform link always exists.

## 3. Login, Register, And Stable Back Navigation

### What Was Happening Before

- `/login` had no stable Back button.
- `/register` had no stable Back button.
- Auth pages relied too much on browser history.
- Login redirect did not strictly respect role separation.

### How It Was Fixed

- Added explicit `Back` link to `/login`.
- Added explicit `Back` link to `/register`.
- Added `Back to Platform` on auth pages.
- Added top-right auth switch:
  - `/login` links to `/register`
  - `/register` links to `/login`
- Back target is role-aware:
  - Unauthenticated: `/`
  - User/premium: `/dashboard`
  - Coach: `/coach`
  - Admin: `/admin`
- Login redirect now uses `roleHomePath`.
- Incomplete onboarding redirects only normal/premium users to `/onboarding/athletic-profile`.

### Routes To Test

- `/login`
- `/register`
- `/onboarding/athletic-profile`
- API:
  - `POST /api/auth/login`
  - `POST /api/auth/register`
  - `GET /api/auth/me`

### How To Test

- Open `/login` while logged out.
- Click `Back`.
- Expected route: `/`.
- Click `Back to Platform`.
- Expected route: `/`.
- Open `/register` while logged out.
- Click `Back`.
- Expected route: `/`.
- Login as `premium@ironforge.dev`.
- Go to `/login`.
- Click `Back`.
- Expected route: `/dashboard`.
- Login as `coach@ironforge.dev`.
- Go to `/login`.
- Click `Back`.
- Expected route: `/coach`.
- Login as `admin@ironforge.dev`.
- Go to `/login`.
- Click `Back`.
- Expected route: `/admin`.

### Expected After Fix

- Auth pages never trap users.
- Back buttons use stable routes, not `router.back()` or `window.history.back()`.
- Login sends each role to the correct primary workspace.
- Public pages remain accessible after login.

## 4. Public Platform Access

### What Was Happening Before

- Logged-in users could lose clear access back to public platform pages.
- Public navigation did not adapt to an existing logged-in session.

### How It Was Fixed

- Updated `src/components/public-nav.tsx`.
- Public nav now detects authenticated users through `/api/auth/me`.
- Logged-in users see `Back to Dashboard`, routed by role.
- Public pages are not blocked by middleware.

### Routes To Test

- `/`
- `/why-choose-us`
- `/coaching`
- `/subscriptions`
- `/about`

### How To Test

- Login as any account.
- Open `/`.
- Click public nav links.
- Confirm pages load without signing out.
- Confirm `Back to Dashboard` goes to:
  - `/dashboard` for user/premium
  - `/coach` for coach
  - `/admin` for admin

### Expected After Fix

- Public marketing/platform pages are accessible to everyone.
- Logged-in users have a stable route back to the platform and back to their role workspace.

## 5. Subscription And Payment Request Cleanup

### What Was Happening Before

- `/subscriptions` exposed a request-style CTA.
- `/payment` let logged-in users submit a plan/payment request.
- Premium gates linked users into the payment-request flow.
- Admin subscription pages were centered on payment request approval.

### How It Was Fixed

- Removed exposed payment request CTAs from `/subscriptions`.
- Replaced subscription CTAs with:
  - `Join Now`
  - `Log In`
  - `Talk to Coach`
- Updated premium gates to link to `/subscriptions`, not `/payment`.
- Replaced `/payment` with a dead-end informational page explaining self-service requests are disabled.
- Changed `POST /api/subscription/requests` to return `410 Gone`.
- Reworked `/admin/subscriptions` into subscription plan and platform subscription visibility, not payment approval.
- Removed payment/request validation schema that was no longer used.

### Routes To Test

- `/subscriptions`
- `/payment`
- `/assigned-exercises`
- `/coach`
- `/admin/subscriptions`
- API:
  - `POST /api/subscription/requests`

### How To Test

- Open `/subscriptions` logged out.
- Confirm there is no `Payment Request`, `Request Premium`, or `Request Plan` button.
- Click `Join Now`.
- Expected route: `/register`.
- Click `Log In`.
- Expected route: `/login`.
- Click `Talk to Coach`.
- Expected route: `/coaching`.
- Login as `premium@ironforge.dev`.
- Open `/subscriptions`.
- Click `Join Now`.
- Expected route: `/dashboard`.
- Login as `coach@ironforge.dev`.
- Open `/subscriptions`.
- Click `Join Now`.
- Expected route: `/coach`.
- Login as `admin@ironforge.dev`.
- Open `/subscriptions`.
- Click `Join Now`.
- Expected route: `/admin`.
- Open `/payment`.
- Expected page says payment requests are not available.
- Send a direct POST to `/api/subscription/requests`.
- Expected response: `410 Gone`.

### Expected After Fix

- No unauthenticated user can request a plan or access a dashboard through subscriptions.
- Subscription pages explain plans but do not grant access.
- Plan access is handled by account creation, login, or admin assignment.

## 6. Nutrition Search Layout And Meal Editing

### What Was Happening Before

- Food search results made users scroll the whole page.
- Today's summary and meal logs were too far down.
- Food results had no contained scrolling area.
- Edit Meal only supported quantity, meal slot/time, and notes.
- Manual macro edits were ignored by the PATCH route.

### How It Was Fixed

- Reworked `/nutrition` into a split layout:
  - Left/top: food search, add custom food, meal logging form.
  - Right/sticky: today's summary and today's logs.
- Food results now use a scrollable container with max height.
- Search input is empty by default.
- New meal logging includes editable macro fields:
  - Calculated calories (kcal)
  - Protein (g)
  - Carbohydrates (g)
  - Fat (g)
- Edit Meal modal now includes:
  - Meal date
  - Meal slot/type
  - Food item
  - Quantity eaten in grams
  - Calories logged
  - Protein logged
  - Carbs logged
  - Fat logged
  - Meal time
  - Notes
- Quantity changes recalculate macros.
- Users can manually override macros before saving.
- Backend `POST /api/nutrition/logs` accepts manual macro values.
- Backend `PATCH /api/nutrition/logs/[logId]` accepts and persists manual macro values.

### Routes To Test

- `/nutrition`
- Coach visibility:
  - `/coach/clients/[clientUserId]`
- API:
  - `GET /api/foods`
  - `POST /api/nutrition/logs`
  - `PATCH /api/nutrition/logs/[logId]`
  - `GET /api/nutrition/summary`
  - `GET /api/coach/clients/[clientUserId]`

### How To Test

- Login as `premium@ironforge.dev`.
- Open `/nutrition`.
- Confirm the search box is empty.
- Search for a food.
- Confirm results scroll inside their own container.
- Select a food.
- Enter quantity in grams.
- Confirm calories/protein/carbs/fat recalculate.
- Manually change protein or carbs.
- Click `Log food`.
- Confirm today's summary updates.
- In today's logs, click `Edit`.
- Change quantity.
- Confirm macros recalculate.
- Manually adjust calories/protein/carbs/fat.
- Save.
- Confirm the table and summary update with the edited values.
- Logout.
- Login as `coach@ironforge.dev`.
- Open `/coach/clients`.
- Open the premium client detail page.
- Confirm nutrition logs show the edited calories/protein values.

### Expected After Fix

- Users do not need to scroll the whole page just to reach logs.
- Logs and summary stay visible and usable.
- Macro edits persist in the database.
- Coach-visible logs reflect edited macro values.

## 7. Workout History, Stable Training Back Links, And Permanent Edit Flow

### What Was Happening Before

- Standalone workout pages did not consistently include stable Back to Training links.
- Users could only edit workouts immediately after entry.
- Workout history did not expose permanent edit links.
- Old standalone/cardio/mobility sessions were hard to revise later.

### How It Was Fixed

- Added stable `Back to Training` links on:
  - `/training/new`
  - `/training/log-workout`
  - `/training/session/[sessionId]`
  - `/training/sessions/[sessionId]`
  - `/training/sessions/[sessionId]/edit`
- Updated `/training` workout history rows with:
  - `View Details`
  - `Edit`
  - `Delete`
  - Status badge
  - Type badge
- Added permanent edit route:
  - `/training/sessions/[sessionId]/edit`
- Edit route updates:
  - Workout title
  - Workout date
  - Workout type
  - Status
  - Start time
  - Duration
  - Notes
  - Strength sets
  - Cardio fields
- Edit flow updates session and sets through real APIs.
- Mesocycle session editing updates the session record only, not template data.

### Routes To Test

- `/training`
- `/training/new`
- `/training/log-workout`
- `/training/session/[sessionId]`
- `/training/sessions/[sessionId]`
- `/training/sessions/[sessionId]/edit`
- API:
  - `GET /api/workouts/history`
  - `GET /api/workouts/sessions/[sessionId]`
  - `PATCH /api/workouts/sessions/[sessionId]`
  - `DELETE /api/workouts/sessions/[sessionId]`
  - `POST /api/workouts/sessions/[sessionId]/sets`
  - `PATCH /api/workouts/sets/[setId]`
  - `DELETE /api/workouts/sets/[setId]`

### How To Test

- Login as `premium@ironforge.dev`.
- Open `/training`.
- Confirm workout history includes mesocycle, standalone strength, and cardio sessions.
- Click `Start standalone workout`.
- Add a strength workout with at least one set.
- Save.
- Leave the page.
- Return to `/training`.
- Find the workout in history.
- Click `Edit`.
- Change title, date, status, notes, and one set.
- Save.
- Refresh the detail page.
- Confirm changes persist.
- Return to `/training`.
- Click `Edit` on the seeded cardio workout.
- Change cardio duration or intensity.
- Save.
- Refresh and confirm changes persist.
- Click `Delete` on a test session.
- Confirm deletion removes it from history.

### Expected After Fix

- Users can edit old workouts later from history.
- History does not hide standalone/cardio/mesocycle sessions.
- Back links return to `/training` without browser history reliance.
- Deletion requires confirmation.

## 8. Profile, Security, And Plan Visibility

### What Was Happening Before

- `/profile` had no password change section.
- Current subscription details were not visible enough.
- Coach/admin profiles reused the athlete profile page.

### How It Was Fixed

- Added password change section to `/profile`.
- Added real backend route:
  - `POST /api/profile/change-password`
- Backend verifies current password using bcrypt.
- Backend hashes the new password before saving.
- Backend never returns password hashes.
- UI validates:
  - Current password required.
  - New password follows registration rules.
  - Confirm password matches.
  - New password cannot equal current password.
- Added subscription details to `/dashboard`.
- Added subscription details to `/profile`.
- Rebuilt `/coach/profile` as coach-account-only profile/security.
- Rebuilt `/admin/profile` as admin-account-only profile/security.

### Routes To Test

- `/dashboard`
- `/profile`
- `/coach/profile`
- `/admin/profile`
- API:
  - `GET /api/profile`
  - `PATCH /api/profile`
  - `POST /api/profile/change-password`

### How To Test

- Login as `premium@ironforge.dev`.
- Open `/dashboard`.
- Confirm current plan, status, start date, and expiry are visible.
- Open `/profile`.
- Confirm same plan details are visible.
- Enter wrong current password.
- Expected error: `Current password is incorrect`.
- Enter weak new password.
- Expected password rule failure.
- Enter mismatched confirmation.
- Expected mismatch message.
- Enter valid password and matching confirmation.
- Expected success message.
- Logout and login with the new password.
- Login as `coach@ironforge.dev`.
- Open `/coach/profile`.
- Confirm it does not show athlete body metrics or weight logging.
- Login as `admin@ironforge.dev`.
- Open `/admin/profile`.
- Confirm it does not show athlete body metrics or weight logging.

### Expected After Fix

- Password changes are real and secure.
- Plan details are visible to normal/premium users.
- Coach/admin profile pages are account/security focused, not personal fitness pages.

## 9. Coach Dashboard And Client Management

### What Was Happening Before

- Coach dashboard could show personal athlete widgets.
- Client lists could drift away from strict relationship-backed data.
- Coach sub-navigation pages were missing or thin.

### How It Was Fixed

- Coach dashboard now shows management stats only:
  - Active clients
  - Pending clients
  - Diet plans
  - Workout plans/tasks
  - Nutrition alerts
  - Completed client work
- Client API uses only `CoachClientRelationship`.
- Query filters by:
  - `coachUserId = current coach`
  - `status = active/pending`
  - relationship exists
- Coach client cards/table show:
  - Client name
  - Email/username
  - Goal
  - Current plan
  - Duration
  - Nutrition compliance
  - Workout adherence
  - Last log
  - Consent status
  - View Client button
- Added management pages:
  - `/coach/clients`
  - `/coach/diet-plans`
  - `/coach/workout-plans`
  - `/coach/reports`
  - `/coach/notes`
- Client detail page shows:
  - Athletic profile
  - Body metrics if consent allows
  - Active diet plan
  - Nutrition logs if consent allows
  - Workout sessions if consent allows
  - Mesocycle status
  - Coach notes
  - Contract/plan duration
  - Consent flags

### Routes To Test

- `/coach`
- `/coach/clients`
- `/coach/clients/[clientUserId]`
- `/coach/diet-plans`
- `/coach/workout-plans`
- `/coach/reports`
- `/coach/notes`
- API:
  - `GET /api/coach/clients`
  - `GET /api/coach/clients/[clientUserId]`
  - `GET /api/coach/clients/[clientUserId]/nutrition`
  - `GET /api/coach/clients/[clientUserId]/workouts`
  - `GET /api/coach/clients/[clientUserId]/diet-plan`
  - `GET /api/coach/notes`
  - `POST /api/coach/notes`

### How To Test

- Login as `coach@ironforge.dev`.
- Open `/coach`.
- Confirm dashboard has no coach personal calories, macros, workouts, mesocycles, weight trend, or food logs.
- Confirm stats are client-management stats.
- Open `/coach/clients`.
- Confirm only relationship-backed clients appear.
- Confirm random free users do not appear unless they have a coach-client relationship.
- Open a client detail page from `View Client`.
- Confirm profile, plan, logs, workouts, mesocycle status, notes, and consent flags appear.
- Open `/coach/diet-plans`.
- Confirm active client diet plans appear.
- Open `/coach/workout-plans`.
- Confirm workout assignments/adherence appear.
- Open `/coach/reports`.
- Confirm platform-style client report stats appear.
- Open `/coach/notes`.
- Confirm notes across clients appear.

### Expected After Fix

- Coach dashboard is management-only.
- Coach sees only actual clients from relationships.
- Consent flags control nutrition/workout/metric visibility.
- Coach cannot use this as a personal fitness dashboard.

## 10. Admin Dashboard And Platform Management

### What Was Happening Before

- Admin dashboard could include irrelevant personal athlete widgets.
- Admin subscription page was centered on payment requests.
- User filtering was limited.

### How It Was Fixed

- Admin dashboard now shows platform stats:
  - Total users
  - Active users
  - Free users
  - Premium users
  - Coaches
  - Admins
  - Food items
  - Exercises
  - Workout sessions
  - Nutrition logs
  - Active subscriptions
  - Content approvals
- Removed payment approval UI from main admin dashboard and admin subscriptions page.
- Rebuilt `/admin/subscriptions` around plan and active subscription visibility.
- Added user filters:
  - Role
  - Subscription status
  - Active/inactive
  - Onboarding completed/incomplete
- Added stable Back to Admin links on nested admin pages.

### Routes To Test

- `/admin`
- `/admin/users`
- `/admin/roles`
- `/admin/permissions`
- `/admin/foods`
- `/admin/exercises`
- `/admin/subscriptions`
- `/admin/analytics`
- `/admin/schema`
- `/admin/profile`
- API:
  - `GET /api/admin/overview`
  - `GET /api/admin/users`
  - `GET /api/admin/analytics`
  - `GET /api/admin/schema-summary`
  - `GET /api/admin/foods`
  - `GET /api/admin/exercises`

### How To Test

- Login as `admin@ironforge.dev`.
- Open `/admin`.
- Confirm dashboard shows platform stats only.
- Confirm no admin personal calories, macros, mesocycles, workouts, food logs, or weight trend appear.
- Open `/admin/users`.
- Use role filter.
- Use subscription filter.
- Use active/inactive filter.
- Use onboarding filter.
- Open `/admin/subscriptions`.
- Confirm it shows plans and active subscription counts, not payment request approval.
- Open `/admin/analytics`.
- Confirm it shows platform analytics.
- Open `/admin/schema`.
- Confirm schema/system overview loads.
- Use Back to Admin links on nested admin pages.

### Expected After Fix

- Admin dashboard is platform-management-only.
- Admin routes focus on users, roles, permissions, foods, exercises, subscriptions, analytics, and schema/system.
- Admin does not use the app as a personal fitness dashboard.

## 11. API And Data Consistency

### What Was Happening Before

- Some UI flows looked real but did not fully persist all fields.
- Meal edit did not save manual macros.
- Workout history did not provide a lasting edit path.
- Password change did not exist.
- Role dashboards could fetch the wrong data shape for strict separation.

### How It Was Fixed

- Nutrition API now persists manual macros when supplied.
- Nutrition summary uses stored logged macros.
- Coach client detail reads stored client logs, so edited values are visible to coaches.
- Workout session PATCH persists general and cardio fields.
- Set PATCH/DELETE endpoints are used by the permanent edit route.
- Password change verifies and hashes server-side.
- Dashboard API rejects coach/admin personal dashboard access.
- Middleware enforces role redirects before pages render.

### Routes/API To Test

- `PATCH /api/nutrition/logs/[logId]`
- `GET /api/nutrition/summary`
- `GET /api/coach/clients/[clientUserId]`
- `PATCH /api/workouts/sessions/[sessionId]`
- `PATCH /api/workouts/sets/[setId]`
- `DELETE /api/workouts/sets/[setId]`
- `POST /api/profile/change-password`
- `GET /api/dashboard`
- `GET /api/coach/clients`
- `GET /api/admin/overview`

### How To Test

- Use the UI flows above first.
- Confirm database-backed state survives refresh.
- Confirm coach/admin manual visits to `/dashboard` redirect.
- Confirm normal/premium users cannot open `/coach` or `/admin`.

### Expected After Fix

- User-facing actions are backed by real route/API/server logic.
- No critical workflow depends on frontend-only state.
- Data visible to coach/admin comes from the correct role-specific APIs.

## 12. Seed Data Changes

### What Was Happening Before

- Coach/admin accounts were seeded with athlete-style personal fitness data.
- Seed created a pending admin-as-client relationship.
- Seed created a pending subscription approval request.
- This made strict role testing confusing.

### How It Was Fixed

- Kept normal user and premium user with personal athlete dashboard data.
- Kept premium user with subscription plan details.
- Kept coach user with client-management role only.
- Kept admin user with platform-management role only.
- Removed coach/admin seeded personal athlete data.
- Removed pending admin-as-client relationship.
- Removed seeded pending subscription request.
- Kept active coach-client relationships.
- Kept assigned client diet plan and nutrition logs.
- Kept standalone strength workout.
- Kept standalone cardio workout.
- Kept mesocycle history for athlete testing.

### How To Test

- Run `npm run db:seed`.
- Login as `premium@ironforge.dev`.
- Confirm athlete dashboard has personal fitness data.
- Login as `coach@ironforge.dev`.
- Confirm coach dashboard has no personal fitness widgets.
- Login as `admin@ironforge.dev`.
- Confirm admin dashboard has no personal fitness widgets.

### Expected After Fix

- Seed data demonstrates strict role separation.
- Demo accounts make QA flows predictable.

## 13. Final Manual QA Checklist

### Auth And Navigation

- `/login` has Back and Back to Platform.
- `/register` has Back and Back to Platform.
- Back buttons use stable routes.
- Login redirects by role.
- Public pages stay accessible after login.

### Subscriptions

- `/subscriptions` has no payment request CTA.
- `Join Now` sends unauthenticated users to `/register`.
- Logged-in `Join Now` sends users to their role home.
- `/payment` does not submit payment requests.

### Nutrition

- Food search input is empty by default.
- Food results scroll inside their own container.
- Logs and summary stay accessible.
- Edit Meal includes quantity, calories, protein, carbs, fat, meal time, and notes.
- Quantity recalculates macros.
- Manual macro changes save.
- Daily summary updates.
- Coach-visible logs reflect edited values.

### Training

- Standalone workout pages have Back to Training.
- Workout history shows mesocycle, standalone strength, cardio, and other session types.
- History has permanent Edit links.
- Old standalone workouts can be edited later.
- Changes persist after refresh.

### Profile

- `/profile` has Change Password.
- Current password is verified.
- Weak new passwords fail validation.
- Plan/subscription details are visible.
- Coach/admin profile pages are not athlete profile pages.

### Coach

- `/coach` has no coach personal tracking widgets.
- `/coach/clients` only shows relationship-backed clients.
- Client detail shows profile/logs/plans/workouts/notes/consent.

### Admin

- `/admin` has no admin personal tracking widgets.
- `/admin` shows platform management stats.
- `/admin/users` filters work.
- `/admin/subscriptions` focuses on plans/subscription records, not payment requests.

### Build

- `npm run build` passes.
- No Prisma errors.
- No TypeScript errors.
- No missing env errors.
- No main navigation dead links.
