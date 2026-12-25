# IronForge Manual Testing Walkthrough

Use this guide as a first-time tester. It starts at the public side of the app, moves through each role, and explains what should happen, what permission is involved, and what a failure looks like.

## 1. Start The App

From the project root:

```bash
npm install
npm run db:generate
npm run db:local
npm run db:push
npm run db:seed
npm run dev
```

If port `3000` is busy, Next.js will print another URL such as `http://localhost:3001`.

Quality check:

```bash
npm run test:app
```

Expected result: lint and production build pass.

## 2. Demo Accounts

| Account | Password | Role | Best For |
| --- | --- | --- | --- |
| `demo@ironforge.dev` | `the DEMO_PASSWORD value` | `free_user` | Free-user nutrition and basic training |
| `premium@ironforge.dev` | `the DEMO_PASSWORD value` | `premium_user` | Full athlete workflow, analytics, adaptive engine |
| `coach@ironforge.dev` | `the DEMO_PASSWORD value` | `coach` | Coach-client consent workflow |
| `admin@ironforge.dev` | `the DEMO_PASSWORD value` | `admin` | User and role administration |

After reseeding, sign out and log in again. Reseeding deletes and recreates users, so old JWTs from localStorage no longer point at valid user IDs. Do not run the destructive seed against real production users.

## 3. Permission Matrix

| Role | Permissions |
| --- | --- |
| `free_user` | `nutrition:log_food`, `nutrition:view_history`, `workout:access_basic`, `workout:log_session`, `content:submit_food`, `content:submit_exercise` |
| `premium_user` | All free permissions plus `nutrition:set_targets`, `workout:access_premium`, `workout:view_analytics`, `adaptive:access_engine` |
| `coach` | Premium-like training/nutrition access plus `coach:manage_clients`, `coach:view_client_logs`, `coach:assign_programs` |
| `content_creator` | `content:submit_food`, `content:submit_exercise`, `workout:create_template` |
| `moderator` | `mod:approve_food`, `mod:approve_exercise` |
| `admin` | All permissions |

Protected backend rule: every protected API request should authenticate, resolve permissions, check the route permission, then check ownership or coach-client consent where relevant.

## 4. Public Landing Page

Route: `/`

Test:

1. Open the app URL.
2. Confirm the dark IronForge landing page appears.
3. Click `Start free`.
4. Go back and click `Demo login`.

Expected:

- `Start free` opens `/register`.
- `Demo login` opens `/login`.
- No login is required to view the landing page.

## 5. Register Flow

Route: `/register`

Test:

1. Enter a new email, username, display name, and a password with at least 8 characters, one number, one uppercase letter, and one special character.
2. Submit.
3. You should land on `/onboarding/athletic-profile`.

Expected backend behavior:

- Creates `User`.
- Hashes password with bcrypt.
- Creates a default empty `AthleteProfile`.
- Assigns default `free_user` role through `UserRole`.
- Issues JWT and sets an auth cookie.

Permission expectation:

- The new user receives only free-user permissions.
- The new user should not be able to access premium-only adaptive recommendations or admin/coach APIs.

Failure checks:

- Duplicate email or username should return conflict.
- Weak passwords should return the exact missing rule.
- Dashboard, nutrition, training, analytics, coach, and admin routes should redirect to onboarding until the athletic profile is complete.

## 6. Login Flow

Route: `/login`

Test:

1. Enter `premium@ironforge.dev` and `the DEMO_PASSWORD value`.
2. Submit.
3. Confirm you land on `/dashboard`.
4. Sign out from the sidebar.
5. Repeat with coach and admin accounts.

Expected:

- Login succeeds for seeded credentials.
- Invalid password returns `401`.
- The UI stores the JWT in localStorage for local testing and the API also sets an httpOnly cookie.

## 7. Dashboard

Route: `/dashboard`

Best account: `premium@ironforge.dev`

Test:

1. Login as premium.
2. Open dashboard.
3. Check calories, protein, active mesocycle, PR count.
4. Check bodyweight trend, macro chart, weekly muscle volume, and adaptive recommendation cards.

Expected:

- Every seeded account has body metrics, an active mesocycle, seeded volume, PRs, today nutrition, and adaptive recommendation records.
- Premium user sees the richest athlete view and an active 6-week mesocycle.
- Dashboard calls `/api/dashboard`.
- Route requires authentication.

Permission notes:

- Dashboard itself is authenticated.
- Data inside it comes from resources owned by the logged-in user.

Failure checks:

- Open `/dashboard` without a token or after sign-out. API calls should fail with authentication errors.

## 8. Nutrition

Route: `/nutrition`

Best account: `premium@ironforge.dev` or `demo@ironforge.dev`

Test food search:

1. Search `chicken`.
2. Select `Chicken breast`.

Expected:

- `/api/foods?query=chicken` returns verified seeded foods.
- Required permission: `nutrition:log_food`.

Test meal logging:

1. Select a food.
2. Confirm the search box starts empty.
3. Add a custom food, edit it, and delete it.
4. Select a food, choose a meal slot, keep today auto-filled, enter quantity, and confirm calories/macros recalculate before submit.
5. Click `Log food`.

Expected:

- A new row appears in the meal table.
- Daily calories/macros update.
- Logged macros are frozen at log time:
  - `caloriesLogged = calories / servingSizeG * quantityG`
  - `proteinLogged = proteinG / servingSizeG * quantityG`
  - `carbsLogged = carbohydratesG / servingSizeG * quantityG`
  - `fatLogged = fatG / servingSizeG * quantityG`

Permissions:

- Search foods: `nutrition:log_food`
- Log foods: `nutrition:log_food`
- View logs and summary: `nutrition:view_history`
- Set nutrition targets through API: `nutrition:set_targets`, premium or admin only

Failure checks:

- Log with an invalid `foodId`: expect `404`.
- Log without token: expect `401`.
- Remove `nutrition:log_food` from a user and retry: expect `403`.

## 9. Training

Route: `/training`

Best account: `premium@ironforge.dev`

Test exercise library:

1. Open Training.
2. Confirm seeded exercises appear with muscle, equipment, and pattern.

Expected:

- Calls `/api/exercises`.
- Required permission: `workout:access_basic`.

Test templates:

1. Confirm two templates appear:
   - IronForge Upper/Lower Hypertrophy 6 Week
   - Beginner Full Body Strength 4 Week
2. Click `Start` on a template.

Expected:

- Starts a `UserMesocycle`.
- If an active mesocycle already exists, choose pause, complete, cancel, or keep current.
- Previous mesocycles remain visible in history and are not overwritten.
- Current mesocycle panel updates.

Permissions:

- View basic templates: `workout:access_basic`
- View premium templates: `workout:access_premium`
- Start template: `workout:access_basic`, plus premium access if template is premium

Failure checks:

- Login as `demo@ironforge.dev`.
- Basic template should work.
- Premium template should be blocked if it is marked premium.

## 10. Workout Session

Route: `/training/session/[sessionId]`

Start from `/training` by clicking `Start session`.

Test set logging:

1. Choose `Barbell Bench Press`.
2. Enter set number, reps, weight, RIR, and RPE.
3. Click `Add set`.

Expected:

- Creates a `SessionSet`.
- Required permission: `workout:log_session`.
- Session must belong to the current user.

Test completion:

1. Add at least one non-warmup set.
2. Click `Complete workout`.
3. You should be routed to `/training/sessions/[sessionId]`.

Expected backend behavior:

- Updates `WorkoutSession.status` to `completed`.
- Sets `completedAt` and `durationSeconds`.
- Estimates 1RM with `weightKg * (1 + repsCompleted / 30)`.
- Upserts `PersonalRecord` if the estimated 1RM is higher.
- Creates `AlgorithmAdjustment`.
- Updates `MuscleGroupVolume` where an active mesocycle exists.

Adaptive recommendation expectation:

- If average actual RIR is much lower than target, recommendation should reduce load or sets.
- If average actual RIR is higher than target, recommendation should increase load or sets.
- If actual RIR is close to target, recommendation should maintain.

Failure checks:

- Try adding a set to another user session ID: expect `404` or `403`.
- Try completing a missing session ID: expect `404`.

## 11. Analytics

Route: `/analytics`

Best account: `premium@ironforge.dev`

Test:

1. Open Analytics.
2. Confirm bodyweight chart renders.
3. Confirm training volume chart renders.
4. Confirm PR table includes estimated 1RM records.
5. Complete a workout from `/training/session/[sessionId]` and return.

Expected:

- New PRs and recommendations should be visible after completion if the set beats the previous value.
- Required API permissions include `workout:log_session`, `workout:view_analytics`, and `adaptive:access_engine` depending on endpoint.

Failure checks:

- Login as free user and call `/api/adaptive/recommendations`: expect `403`.

## 12. Coach Area

Route: `/coach`

Best account: `coach@ironforge.dev`

Test:

1. Login as coach.
2. Open Coach.
3. Confirm only active coach-client relationships appear as clients.
4. Confirm consent badges for nutrition, workouts, and metrics.

Expected:

- `/api/coach/clients` returns active relationships.
- Required permission: `coach:manage_clients`.
- Coach diet plans require active nutrition consent.
- Client diet completion is allowed only after logged calories and protein meet the plan threshold.

Consent tests:

Use API or a REST client:

```bash
GET /api/coach/clients/[premiumUserId]/nutrition
GET /api/coach/clients/[premiumUserId]/workouts
```

Expected:

- Coach can view premium user nutrition/workouts only because:
  - relationship status is `active`
  - `clientConsent` is true
  - relevant access flag is true
  - coach has `coach:view_client_logs`

Failure checks:

- Login as `demo@ironforge.dev` and call coach client routes: expect `403`.
- Set relationship consent false in database and retry as coach: expect `403`.

## 13. Admin Area

Route: `/admin`

Best account: `admin@ironforge.dev`

Test:

1. Login as admin.
2. Open Admin.
3. Confirm users and their roles are listed.
4. Create a new user with the `Free Athlete` plan and `free_user` role.
5. Edit that user and switch the plan to `Premium Athlete`.
6. Select `premium_user`, save, then login as that user.
7. Confirm `/api/auth/me` includes premium permissions such as `adaptive:access_engine`.
8. Return as admin and delete the test user.

Expected:

- Calls `/api/admin/users`.
- Required permission: `admin:view_all_users`.
- Create/edit/delete calls require `admin:assign_roles`.
- Plan changes create a new active `UserSubscription`, replace the previous active subscription, update `User.subscriptionStatus`, and rewrite roles.
- Role choices are constrained by the selected plan in both UI and backend validation.

Role assignment API test:

```bash
PATCH /api/admin/users/[userId]/roles
{
  "roleNames": ["premium_user"]
}
```

Expected:

- Existing roles for that user are replaced.
- New role rows are inserted with `assignedBy` set to the admin user.
- Required permission: `admin:assign_roles`.

Failure checks:

- Login as coach or premium and open `/admin`: API should return `403`.
- Direct page route protection should also block it:
  - anonymous `/admin` redirects to `/login?next=%2Fadmin`
  - premium `/admin` redirects to `/dashboard?blocked=%2Fadmin`
  - admin `/admin` returns `200`

## 14. Schema Page

Route: `/schema`

Test:

1. Open Schema page.
2. Confirm all major database tables are listed.
3. Compare with `docs/schema.md`.

Expected:

- Page gives a quick table map.
- `docs/schema.md` gives field-level details.

## 15. Direct API Testing

Login and reuse the token:

```bash
$base = "http://localhost:3000"
$login = Invoke-RestMethod -Method Post -Uri "$base/api/auth/login" -ContentType "application/json" -Body (@{
  email = "premium@ironforge.dev"
  password = "the DEMO_PASSWORD value"
} | ConvertTo-Json)
$headers = @{ Authorization = "Bearer $($login.token)" }
```

Dashboard:

```bash
Invoke-RestMethod -Uri "$base/api/dashboard" -Headers $headers
```

Food search:

```bash
Invoke-RestMethod -Uri "$base/api/foods?query=chicken" -Headers $headers
```

Nutrition summary:

```bash
Invoke-RestMethod -Uri "$base/api/nutrition/summary?date=$(Get-Date -Format 'yyyy-MM-dd')" -Headers $headers
```

Adaptive recommendations:

```bash
Invoke-RestMethod -Uri "$base/api/adaptive/recommendations" -Headers $headers
```

Expected:

- Premium account succeeds.
- Free account gets `403` for adaptive recommendations.

## 16. First-Time Tester Checklist

Use this order:

1. Public landing loads.
2. Register creates a free account.
3. Login works for premium, coach, and admin.
4. Dashboard loads premium seeded data.
5. Nutrition search works.
6. Meal logging updates totals.
7. Training exercise library loads.
8. Mesocycle template starts.
9. Workout session starts.
10. Set logging works.
11. Workout completion creates adaptive recommendation.
12. Analytics shows PR/bodyweight/volume.
13. Coach sees only consented client data.
14. Admin sees users and roles.
15. Free user is blocked from premium/admin/coach endpoints.

## 17. What To Watch For

- `401`: no token, expired/invalid token, or signed out.
- `403`: token is valid, but role lacks permission or coach consent is missing.
- `404`: resource does not exist or does not belong to the user.
- `422`: request body failed Zod validation.
- `500`: server error; check terminal logs.

## 18. Current Known Development Tradeoffs

- The UI stores JWT in localStorage for local testing. Production should rely on httpOnly cookies and CSRF-aware protected mutations.
- The local shadcn-style components are implemented in `src/components/ui` rather than installed through the shadcn CLI.
- Manual browser testing should be done in Chrome/Edge against the printed local URL after `npm run dev`.
