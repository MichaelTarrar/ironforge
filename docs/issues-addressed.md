# IronForge Issues Addressed And How To Test Them

This document explains what was broken or missing, how it was fixed, where the fix lives, what changed after the fix, and the exact routes to test.

Use seeded demo accounts after running `npm run db:seed`:

- `demo@ironforge.dev` / `Password123!` / `free_user`
- `premium@ironforge.dev` / `Password123!` / `premium_user`
- `coach@ironforge.dev` / `Password123!` / `coach`
- `admin@ironforge.dev` / `Password123!` / `admin`

Before testing, run:

```bash
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run build
npm run dev
```

Expected verification result:

- `npm run build` passes.
- `npm run lint` passes.
- The app runs at `http://localhost:3000` unless Next.js chooses another port.

Important seed warning:

- `npm run db:seed` deletes and recreates demo data.
- Do not run the destructive seed against real user data.

## 1. Public Platform Pages

### Before

- The landing page felt like a basic join/login page.
- It did not explain the full platform.
- There were no real public marketing/platform routes.
- Logged-in users had no clear way back to the public platform pages.
- Auth route protection could steer authenticated users away from public pages.

### Fixed

- Rebuilt the public landing page as a premium IronForge platform overview.
- Added a reusable public navigation bar.
- Added public pages for platform positioning, coaching, plans, and about content.
- Public pages stay public before and after login.
- Added `Back to Platform` in the logged-in sidebar.
- Removed middleware behavior that redirected logged-in users away from `/login` and `/register` automatically.

### Routes

- `/`
- `/why-choose-us`
- `/coaching`
- `/subscriptions`
- `/about`
- Logged-in app sidebar link: `Back to Platform` -> `/`

### How To Test

- Open `http://localhost:3000/`.
- Click `Why Choose Us`, `Coaching`, `Subscriptions`, and `About`.
- Login as `premium@ironforge.dev`.
- Open `/` again while logged in.
- In the logged-in sidebar, click `Back to Platform`.

### Expected

- All public pages load without requiring login.
- Logged-in users can browse public pages without signing out.
- Sidebar `Back to Platform` returns to `/`.

## 2. Registration, Login, And Password UX

### Before

- Password rules were unclear.
- Frontend and backend password validation only required length.
- Users did not know why password submission failed.
- Auth inputs relied too heavily on placeholders.
- Login error text was generic.

### Fixed

- Added shared password rules in `src/lib/validators.ts`.
- Strengthened registration and admin-created-user passwords.
- Added visible labels, placeholders, helper text, and real-time password feedback.
- Added confirm password validation.
- Improved backend login errors:
  - `Invalid email or password`
  - `Account not active`
  - Zod validation errors for missing fields
- Updated seed passwords to `Password123!`.

### Routes

- `/register`
- `/login`
- API:
  - `POST /api/auth/register`
  - `POST /api/auth/login`
  - `GET /api/auth/me`

### How To Test

- Go to `/register`.
- Enter a weak password like `password`.
- Watch the password rules stay incomplete.
- Enter `Password123!`.
- Confirm password with a different value.
- Submit.
- Go to `/login`.
- Try an incorrect password.
- Login with `premium@ironforge.dev` / `Password123!`.

### Expected

- Weak password shows exact unmet rules.
- Mismatched confirm password shows `Passwords do not match`.
- Valid registration sends the new user to `/onboarding/athletic-profile`.
- Invalid login shows human-readable error text.
- Valid login routes onboarded users to `/dashboard`.

## 3. Mandatory Athletic Profile Onboarding

### Before

- New users could access the dashboard before completing athletic details.
- Dashboard, nutrition, training, and analytics could be reached with incomplete profiles.
- The app had no dedicated onboarding route.

### Fixed

- Added mandatory onboarding route.
- Middleware blocks protected app areas until onboarding is complete.
- Onboarding writes:
  - `User.heightCm`
  - `User.biologicalSex`
  - `AthleteProfile`
  - first `BodyMetric`
  - `User.onboardingCompleted = true`
- Auth token now includes onboarding state.

### Routes

- `/onboarding/athletic-profile`
- Blocked until onboarded:
  - `/dashboard`
  - `/nutrition`
  - `/training`
  - `/analytics`
  - `/coach`
  - `/admin`
- Still public:
  - `/`
  - `/why-choose-us`
  - `/coaching`
  - `/subscriptions`
  - `/login`
  - `/register`

### API

- `POST /api/onboarding/athletic-profile`
- `GET /api/auth/me`

### How To Test

- Register a new user at `/register`.
- After submit, confirm redirect to `/onboarding/athletic-profile`.
- Try manually opening `/dashboard` before completing onboarding.
- Fill:
  - Height in cm
  - Current weight in kg
  - Primary fitness goal
  - Experience level
  - Available training days per week
  - Training age in years
  - Biological sex
  - Optional body fat percentage, injury notes, equipment, waist, notes
- Submit.

### Expected

- Protected routes redirect to onboarding until the form is complete.
- After submit, user goes to `/dashboard`.
- First weight/body metric exists for today.
- `GET /api/auth/me` shows `onboardingCompleted: true`.

## 4. Profile And Body Metric History

### Before

- There was no full user profile workflow.
- Bodyweight trend could feel static unless seed data existed.
- Users could not clearly add a weight entry from dashboard/profile.

### Fixed

- Added `/profile`.
- Added role aliases:
  - `/coach/profile`
  - `/admin/profile`
- Added editable athletic profile fields.
- Added body metric add/update/delete API routes.
- Dashboard now links to `Add Weight Entry`.
- Profile shows body metric history and chart.

### Routes

- `/profile`
- `/coach/profile`
- `/admin/profile`
- Dashboard button: `/dashboard` -> `Add Weight Entry`

### API

- `GET /api/profile`
- `PATCH /api/profile`
- `GET /api/body-metrics`
- `POST /api/body-metrics`
- `PATCH /api/body-metrics/[metricId]`
- `DELETE /api/body-metrics/[metricId]`

### How To Test

- Login as `premium@ironforge.dev`.
- Open `/dashboard`.
- Click `Add Weight Entry`.
- On `/profile`, edit athletic profile fields.
- Add a weight entry with today auto-filled.
- Refresh `/dashboard`.

### Expected

- Profile fields save.
- New weight appears in body metric history.
- Dashboard bodyweight trend uses actual `BodyMetric` data.

## 5. Global Labels And Date Defaults

### Before

- Many inputs used placeholder-only UI.
- Numeric fields were not always clear about units.
- Date fields often required manual entry.

### Fixed

- Added visible labels across updated forms.
- Numeric labels now include units:
  - grams
  - kcal
  - kg
  - cm
  - seconds
  - minutes
  - percent
- Added `Required` and `Optional` indicators.
- Meal, body metric, workout, task, and plan dates default to current date where relevant.

### Routes To Inspect

- `/register`
- `/login`
- `/onboarding/athletic-profile`
- `/profile`
- `/nutrition`
- `/training/new`
- `/training/session/[sessionId]`
- `/coach`
- `/admin`
- `/payment`

### Expected

- No important form should rely only on placeholder text.
- Log dates default to today.
- Users can change dates when needed.

## 6. Food Search, Food CRUD, And Meal Logging

### Before

- Food search defaulted to `chicken`.
- Search felt seeded-only.
- Users could not add/edit/delete their own foods.
- Meal logging did not clearly label fields.
- Logged meal edit/delete routes were missing.
- Meal time and notes were not stored.

### Fixed

- Food search starts empty.
- Users can add personal custom foods.
- Users can edit/delete foods they created.
- Admin/moderator can manage public foods.
- Global seeded foods are searchable and preserved.
- Meal logging computes calories/protein/carbs/fat before submit.
- Logged macros are frozen in `DailyNutritionLog`.
- Meal logs can be edited and deleted.
- Added `mealTime` and `notes` to nutrition logs.

### Routes

- `/nutrition`

### API

- `GET /api/foods?query=`
- `POST /api/foods`
- `PATCH /api/foods/[foodId]`
- `DELETE /api/foods/[foodId]`
- `GET /api/nutrition/logs`
- `POST /api/nutrition/logs`
- `PATCH /api/nutrition/logs/[logId]`
- `DELETE /api/nutrition/logs/[logId]`
- `GET /api/nutrition/summary`

### How To Test

- Login as `premium@ironforge.dev`.
- Open `/nutrition`.
- Confirm search input is empty.
- Search `chicken`.
- Select `Chicken breast`.
- Change quantity eaten in grams and watch computed macros update.
- Click `Log food`.
- Edit the logged meal quantity.
- Delete the logged meal.
- Click `Add Custom Food`.
- Create a food with:
  - Food name
  - Serving size in grams
  - Calories per serving
  - Protein/carbs/fat grams per serving
- Edit that custom food.
- Delete that custom food.

### Expected

- Seeded foods stay searchable.
- Personal foods appear in search for their owner.
- Users cannot delete public seeded foods unless admin/moderator.
- Quantity changes recalculate macros.
- Meal table updates after log/edit/delete.

## 7. Assigned Diet Plan Completion

### Before

- Coach-assigned diet work could be marked complete without real food logs.
- Coach could not properly inspect the food that made up the completion.

### Fixed

- Added `CoachDietPlan`.
- Added `DietPlanDayCompletion`.
- Client completion is validated against actual daily nutrition logs.
- Completion requires calorie and protein threshold.
- Coach can assign plans with:
  - Client
  - Title
  - Start date
  - End date
  - Daily calorie target
  - Protein target
  - Optional carbs/fat targets
  - Minimum completion threshold percentage
  - Notes
  - Duration label
- User-facing assigned plan page reads real logged totals.

### Routes

- User:
  - `/nutrition`
  - `/assigned-diet`
- Coach:
  - `/coach`
  - `/coach/clients/[clientUserId]`

### API

- `GET /api/nutrition/assigned-plan`
- `POST /api/nutrition/assigned-plan/complete`
- `POST /api/coach/diet-plans`
- `GET /api/coach/clients/[clientUserId]/diet-plan`
- `GET /api/coach/clients/[clientUserId]/nutrition`

### How To Test

- Login as `premium@ironforge.dev`.
- Open `/assigned-diet`.
- Open `/nutrition`.
- Review the assigned plan card.
- If completion is locked, log more food until calories and protein meet threshold.
- Click `Mark day complete`.
- Login as `coach@ironforge.dev`.
- Open `/coach`.
- Click a client detail route.
- Review active diet plan and nutrition logs.

### Expected

- Client cannot complete a plan day below threshold.
- Error explains logged calories versus required calories.
- Once threshold is met, completion succeeds.
- Coach sees client foods, meal slots, quantities, macros, and completion status.

## 8. Standalone Workouts, Cardio, And Session Detail

### Before

- Training was mostly mesocycle-only.
- Users could not log a single standalone workout.
- Cardio options were missing.
- Session details were thin.
- Workout inputs were not fully labeled.

### Fixed

- Added standalone workout route.
- Added workout type choices:
  - Strength
  - Hypertrophy
  - Cardio
  - Mobility
  - Recovery
  - Conditioning
  - Sport
  - Custom
- Added cardio activity fields.
- Added exercise/set fields with labels and units.
- Added session detail page.
- Added edit/delete for workout sessions.

### Routes

- `/training`
- `/training/new`
- `/training/new?type=cardio`
- `/training/new?type=mobility`
- `/training/session/[sessionId]`
- `/training/sessions/[sessionId]`

### API

- `POST /api/workouts/standalone`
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
- Click `Start standalone workout`.
- Fill workout title and date.
- Choose `strength` or `hypertrophy`.
- Add exercise sets with:
  - Exercise name/select
  - Reps completed
  - Weight in kg
  - RIR
  - RPE
  - Rest period in seconds
  - Warm-up checkbox
  - Notes
- Save.
- Open the generated `/training/sessions/[sessionId]`.
- Edit the workout details.
- Delete a test workout if desired.
- Open `/training/new?type=cardio`.
- Fill:
  - Activity type
  - Duration in minutes
  - Optional distance in km
  - Optional average heart rate
  - Optional calories burned
  - Intensity
- Save and inspect the detail page.

### Expected

- Strength/hypertrophy workouts require sets.
- Cardio requires duration.
- Detail page shows workout title, type, date/time, status, sets, cardio details, PRs, recommendations, and notes.
- Owned standalone workouts can be edited/deleted.

## 9. Mesocycle State Management

### Before

- Starting a new mesocycle archived/overwrote the active state automatically.
- Users had no choice about what happened to the old active cycle.
- History visibility was weak.

### Fixed

- Active mesocycles are never deleted.
- Starting a new mesocycle while another is active now requires a choice.
- Supported statuses:
  - `active`
  - `paused`
  - `completed`
  - `cancelled`
  - `archived`
- Training page shows current, paused, completed, cancelled, archived/old cycles.
- Added controls:
  - Pause
  - Resume
  - Complete
  - Cancel
  - Archive

### Routes

- `/training`

### API

- `GET /api/mesocycles/current`
- `GET /api/mesocycles/history`
- `POST /api/mesocycles/start`
- `PATCH /api/mesocycles/[userMesoId]/status`

### How To Test

- Login as `premium@ironforge.dev`.
- Open `/training`.
- Confirm active mesocycle is shown.
- Click `Start` on another template.
- In the confirmation modal, choose:
  - `Pause current and start new`
  - or `Complete current and start new`
  - or `Cancel current and start new`
  - or `Keep current and do not start new`
- Review history cards.

### Expected

- Starting a new cycle with an active cycle does not silently overwrite history.
- Old cycle remains visible in history with correct status.
- API returns `409` if no action is provided while an active mesocycle exists.

## 10. Coach Dashboard And Client Detail

### Before

- Coach dashboard showed user-centric data.
- Client list could include users that should not be treated as coach clients.
- Coach could not see a rich client detail view.
- Notes and plan duration context were thin.

### Fixed

- Coach dashboard now focuses on client management.
- Client list comes from `CoachClientRelationship`.
- Coach sees only active assigned clients.
- Added client detail page.
- Added private coach notes.
- Added diet plan assignment from coach dashboard.
- Added contract/plan duration fields.

### Routes

- `/coach`
- `/coach/profile`
- `/coach/clients/[clientUserId]`

### API

- `GET /api/coach/clients`
- `GET /api/coach/clients/[clientUserId]`
- `GET /api/coach/clients/[clientUserId]/nutrition`
- `GET /api/coach/clients/[clientUserId]/workouts`
- `GET /api/coach/clients/[clientUserId]/diet-plan`
- `POST /api/coach/diet-plans`
- `GET /api/coach/notes?clientUserId=`
- `POST /api/coach/notes`

### How To Test

- Login as `coach@ironforge.dev`.
- Open `/coach`.
- Confirm dashboard shows clients, tasks, diet plans, alerts, notes/report concepts.
- Confirm it does not show the coach's own calorie dashboard as the main content.
- Click a client in the table.
- On `/coach/clients/[clientUserId]`, inspect:
  - Account info
  - Athletic profile
  - Body metrics
  - Current weight trend
  - Active diet plan
  - Nutrition logs
  - Workout sessions
  - Mesocycle status
  - Consent flags
  - Private notes
- Create a private note.

### Expected

- Only assigned active clients appear.
- Client data respects consent/access flags.
- Free users do not appear unless they have an explicit active coach relationship.
- Private notes are coach-facing.

## 11. Admin Dashboard And Admin Pages

### Before

- Admin dashboard showed personal athlete-style widgets.
- Admin did not have enough platform-management-focused pages.

### Fixed

- Admin dashboard now focuses on platform operations.
- Added admin management routes.
- Added platform counts:
  - users
  - active users
  - premium users
  - coaches
  - food items
  - exercises
  - workout sessions
  - nutrition logs
- Added content moderation views for food and exercises.
- Added analytics and schema summary APIs/pages.

### Routes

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

### API

- `GET /api/admin/overview`
- `GET /api/admin/users`
- `PATCH /api/admin/users/[userId]/roles`
- `GET /api/admin/foods`
- `GET /api/admin/exercises`
- `GET /api/admin/analytics`
- `GET /api/admin/schema-summary`

### How To Test

- Login as `admin@ironforge.dev`.
- Open `/admin`.
- Confirm platform stats and management tabs are visible.
- Open each admin route listed above.
- In `/admin`, create/edit a test user.
- Open `/admin/foods` and `/admin/exercises`.

### Expected

- Admin sees platform management data, not personal calorie widgets.
- Users, roles, subscriptions, foods, exercises, analytics, and schema routes load.
- Non-admin users are blocked from admin routes.

## 12. Premium, Paid, Coach, And Admin Labels

### Before

- Premium/paid/admin-only features were not clear.
- Locked or role-specific features could look empty or confusing.

### Fixed

- Added badges and labels:
  - `Free`
  - `Premium`
  - `Coach Plan`
  - `Admin Only`
- Added labels to:
  - Mesocycle templates
  - Assigned diet plan
  - Subscription page
  - Admin pages
  - Exercise access labels
- Role navigation now hides irrelevant main dashboard items.

### Routes To Test

- `/subscriptions`
- `/training`
- `/assigned-diet`
- `/admin`
- `/coach`

### Expected

- Users understand which features are free, premium, coach-plan, or admin-only.
- Wrong-role dashboards are not cluttered with irrelevant panels.

## 13. Backend And API Consistency

### Before

- Several frontend workflows had no matching API routes.
- Some routes could not edit/delete records.
- Coach plan completion and mesocycle history behavior were incomplete.

### Fixed

- Added missing API routes for frontend workflows.
- Added ownership checks for user-owned resources.
- Added coach relationship and consent checks for client resources.
- Added 401/403/404/422-style behavior where appropriate.

### Core API Groups Added Or Fixed

- Auth/Profile:
  - `GET /api/auth/me`
  - `PATCH /api/profile`
  - `POST /api/onboarding/athletic-profile`
  - `GET /api/body-metrics`
  - `POST /api/body-metrics`
  - `PATCH /api/body-metrics/[metricId]`
  - `DELETE /api/body-metrics/[metricId]`
- Food:
  - `GET /api/foods`
  - `POST /api/foods`
  - `PATCH /api/foods/[foodId]`
  - `DELETE /api/foods/[foodId]`
- Nutrition:
  - `GET /api/nutrition/logs`
  - `POST /api/nutrition/logs`
  - `PATCH /api/nutrition/logs/[logId]`
  - `DELETE /api/nutrition/logs/[logId]`
  - `GET /api/nutrition/summary`
  - `GET /api/nutrition/assigned-plan`
  - `POST /api/nutrition/assigned-plan/complete`
- Training:
  - `GET /api/exercises`
  - `GET /api/mesocycles/current`
  - `GET /api/mesocycles/history`
  - `POST /api/mesocycles/start`
  - `PATCH /api/mesocycles/[userMesoId]/status`
  - `POST /api/workouts/standalone`
  - `GET /api/workouts/history`
  - `GET /api/workouts/sessions/[sessionId]`
  - `PATCH /api/workouts/sessions/[sessionId]`
  - `DELETE /api/workouts/sessions/[sessionId]`
  - `POST /api/workouts/sessions/[sessionId]/sets`
  - `PATCH /api/workouts/sets/[setId]`
  - `DELETE /api/workouts/sets/[setId]`
- Coach:
  - `GET /api/coach/clients`
  - `GET /api/coach/clients/[clientUserId]`
  - `POST /api/coach/diet-plans`
  - `GET /api/coach/clients/[clientUserId]/diet-plan`
  - `GET /api/coach/clients/[clientUserId]/nutrition`
  - `GET /api/coach/clients/[clientUserId]/workouts`
  - `POST /api/coach/notes`
  - `GET /api/coach/notes?clientUserId=`
- Admin:
  - `GET /api/admin/overview`
  - `GET /api/admin/users`
  - `PATCH /api/admin/users/[userId]/roles`
  - `GET /api/admin/foods`
  - `GET /api/admin/exercises`
  - `GET /api/admin/analytics`
  - `GET /api/admin/schema-summary`

## 14. Database And Seed Data

### Before

- Schema did not support all requested workflow fields.
- Seed data did not cover standalone/cardio workouts, diet plan completion, paused/completed mesocycles, or custom foods.

### Fixed

- Added optional fields to avoid destructive schema changes.
- Added new coach diet plan models.
- Added updated seed data:
  - Demo onboarded users
  - Body metrics
  - Personal custom food
  - Standalone strength workout
  - Cardio workout
  - Completed mesocycle
  - Active mesocycle
  - Paused mesocycle
  - Active coach-client relationship
  - Assigned coach diet plan
  - Diet plan completion
  - Coach notes
  - Admin-visible content

### Files

- `prisma/schema.prisma`
- `prisma/seed.ts`

### How To Test

- Run `npm run db:seed`.
- Login as each demo user.
- Check:
  - `/dashboard`
  - `/nutrition`
  - `/training`
  - `/coach`
  - `/admin`

### Expected

- Demo data supports realistic workflows across athlete, coach, and admin roles.

## 15. Final Verification Checklist

Run:

```bash
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run lint
npm run build
```

Expected:

- Prisma client generation passes.
- Prisma schema push passes.
- Seed runs successfully.
- Lint passes.
- Build passes.

Smoke routes:

- `/`
- `/why-choose-us`
- `/coaching`
- `/subscriptions`
- `/about`
- `/login`
- `/register`
- `/onboarding/athletic-profile`
- `/dashboard`
- `/profile`
- `/nutrition`
- `/assigned-diet`
- `/training`
- `/training/new`
- `/coach`
- `/admin`

Smoke API checks:

- Login:
  - `POST /api/auth/login`
- Assigned plan:
  - `GET /api/nutrition/assigned-plan`
- Coach clients:
  - `GET /api/coach/clients`
- Food CRUD:
  - `POST /api/foods`
  - `PATCH /api/foods/[foodId]`
  - `DELETE /api/foods/[foodId]`
- Mesocycle conflict:
  - `POST /api/mesocycles/start` while active cycle exists should return `409` unless an action is provided.

