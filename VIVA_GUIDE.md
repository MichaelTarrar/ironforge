# IronForge viva guide

How to open the project, what every file does, and where to look when you are asked about something.

In VS Code: **Ctrl+P** opens a file by name, **Ctrl+Shift+F** searches the whole project, **Ctrl+G** jumps to a line.

## Contents

1. [One-minute summary](#1-one-minute-summary)
2. [Open everything](#2-open-everything)
3. [Demo route](#3-demo-route)
4. ["Show me where..."](#4-show-me-where)
5. [How a request travels](#5-how-a-request-travels)
6. [Likely questions](#6-likely-questions)
7. [Small changes you may be asked to make](#7-small-changes-you-may-be-asked-to-make)
8. [Every file](#8-every-file)
9. [If something breaks](#9-if-something-breaks)

## 1. One-minute summary

IronForge is a full-stack fitness web app. Athletes log meals and workouts. When a program workout is finished, the app compares the effort with the target and suggests the next weight. Coaches assign diet and workout plans to clients. Admins manage users, roles, foods and exercises.

| Part | Technology |
| --- | --- |
| Frontend and backend | Next.js 16, React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Database | MongoDB Atlas, through Prisma 6 |
| Login | JWT in an HTTP-only cookie, bcrypt password hashes |
| Validation | Zod |
| Data loading in the browser | TanStack Query |
| Charts | Recharts |
| Hosting | Netlify, redeploys on a push to `main` |

Size: 56 pages, 71 API route files, 35 database models.

**Where it came from:** it is based on [an open project by Abdullah Hassan](https://github.com/abdullahhrajpoot/ironforge-ai-fitness-platform). This version moved the database from PostgreSQL to MongoDB, moved hosting from Vercel to Netlify, redesigned the interface and simplified the backend.

## 2. Open everything

### The live site

https://ironforge-fitness-app.netlify.app/login, then click a demo account. The password for all four is `password123`.

| Account | Role | Lands on |
| --- | --- | --- |
| `demo@ironforge.dev` | Free athlete | `/dashboard` |
| `premium@ironforge.dev` | Premium athlete | `/dashboard` |
| `coach@ironforge.dev` | Coach | `/coach` |
| `admin@ironforge.dev` | Admin | `/admin` |

### The code on a computer that is already set up

Open the `ironforge` folder in VS Code, open a terminal with **Ctrl+`** and run:

```bash
npm run dev
```

Open http://localhost:3000. Press Ctrl+C to stop. The database is whichever one `DATABASE_URL` in `.env` points to. If that is the live one, changes you make locally also show on the live site.

### The database

```bash
npm run db:studio
```

This opens Prisma Studio, where each model is a table you can browse. The same data is on [cloud.mongodb.com](https://cloud.mongodb.com) under the cluster's collections.

### From a fresh clone

Needs Node.js 22.

```bash
git clone https://github.com/MichaelTarrar/ironforge.git
cd ironforge
npm install
cp .env.example .env
```

Fill in `.env` (`DATABASE_URL`, a long random `JWT_SECRET`, and `DEMO_PASSWORD="password123"`). For a local database, run `npm run db:local` in its own terminal; the first run downloads close to 900 MB. Then:

```bash
npm run db:push
npm run db:seed
npm run dev
```

### Other commands

| Command | What it does |
| --- | --- |
| `npm run build` | Production build, also checks types |
| `npm run lint` | Code style check. It currently reports 8 errors and 2 warnings; the build still passes |
| `npm run test:smoke` | API and permission tests against a running app |
| `npm run db:seed` | **Deletes everything in the database**, then loads fresh demo data |

Demo meals are dated the day they are loaded (UTC). If "Today" is empty, run `npm run db:seed` again.

## 3. Demo route

About five minutes.

1. **Home page:** add plates to the barbell and change the reps. The estimated max updates. Switch light and dark mode.
2. **Premium athlete, Dashboard:** today's calories and macros, current program, next weights.
3. **Nutrition:** search a food, enter grams, log it. The totals change.
4. **Training:** start a workout from the current program, log a few sets with their RIR and complete it. That is what creates a next-weight suggestion and updates records. Workouts logged at `/training/new` are only saved.
5. **Analytics:** bodyweight, volume by muscle and personal records.
6. **Coach:** open a client, show their logs, then a diet or workout plan.
7. **Admin:** users, roles and permissions, subscription requests.
8. **Security:** while signed in as an athlete, type `/admin` in the address bar. You are sent back to the dashboard.

## 4. "Show me where..."

| Question | File | Look for |
| --- | --- | --- |
| Where is the login page? | `src/app/login/page.tsx` | |
| Where is login checked? | `src/app/api/auth/login/route.ts` | `comparePassword` |
| Where is sign-up handled? | `src/app/api/auth/register/route.ts` | `prisma.user.create` |
| Where are passwords hashed? | `src/lib/auth.ts` | `hashPassword` (bcrypt, cost 12) |
| Where is the JWT made? | `src/lib/auth.ts` | `startSession`, `jwt.sign` |
| Where is the JWT checked? | `src/lib/auth.ts` and `src/proxy.ts` | `getSessionUser`, `verifyJwt` |
| Where is the cookie set? | `src/lib/auth.ts` | `writeCookie` |
| Where are pages protected? | `src/proxy.ts` | `proxy`, `areas` |
| Where are APIs protected? | `src/lib/route.ts` | `route` |
| Where are roles given permissions? | `prisma/seed.ts` | `rolePermissionMap` |
| Where is coach access checked? | `src/lib/permissions.ts` | `canView` |
| Where is the database connected? | `src/lib/prisma.ts`, `src/lib/create-prisma-client.ts` | `createPrismaClient` |
| Where are the tables defined? | `prisma/schema.prisma` | `model` |
| Where is input validated? | `src/lib/validators.ts` | the schema name, such as `loginSchema` |
| Where are calories worked out? | `src/lib/nutrition.ts` | `calculateLoggedMacros` |
| Where is the next weight chosen? | `src/lib/progression.ts` | `recommendLoad` |
| What happens when a program workout ends? | `src/lib/adaptive-engine.ts` | `completeWorkoutAndRecommend` |
| Where is the one-rep max formula? | `src/lib/prs.ts` | `estimateOneRepMax` |
| Where are the charts? | `src/components/charts.tsx` | |
| Where are colours and themes? | `src/app/globals.css` | `data-theme` |
| Where is the menu? | `src/components/app-shell.tsx`, `src/lib/access-control.ts` | `appNavItems` |
| Where are errors handled? | `src/lib/api.ts` | `fail` |
| Where does the browser call the API? | `src/lib/client-api.ts` | `api` |
| Where is CRUD? | `src/app/api/nutrition/logs/` | `GET`, `POST`, then `PATCH`, `DELETE` in `[logId]` |
| Where is a transaction? | `src/lib/subscriptions.ts` | `$transaction` |
| Where are the tests? | `scripts/smoke-test.mjs` | |

**Finding any page or API from its address:** the folder path is the address. `/training/new` is `src/app/training/new/page.tsx`, and `/api/foods` is `src/app/api/foods/route.ts`. A folder in square brackets, such as `[foodId]`, is a value that changes.

## 5. How a request travels

Logging a meal, step by step:

1. The form in `src/app/nutrition/page.tsx` calls `api("/api/nutrition/logs", { method: "POST" })`.
2. `src/lib/client-api.ts` sends it. The browser attaches the login cookie by itself.
3. `route("nutrition:log_food", ...)` in `src/lib/route.ts` checks the token and the permission. It answers 401 if you are not signed in, or 403 if you lack the permission.
4. `src/app/api/nutrition/logs/route.ts` validates the body with `nutritionLogSchema`. Bad input gets a 422.
5. It finds the food, works out the macros with `calculateLoggedMacros`, and saves with `prisma.dailyNutritionLog.create`.
6. The page reloads its data through TanStack Query, so the totals update.

## 6. Likely questions

**Where is the AI?**
There is no machine-learning model or outside AI service. The "adaptive engine" is rule-based: it compares logged effort with a target and applies fixed rules.

**How does it choose the next weight?**
It uses RIR, reps in reserve: how many more reps you could have done. If your average is more than 1 above the target, add 2.5% and one set. If it is more than 1 below, take off 2.5% and one set. Otherwise keep the weight.
Example: target 2, you logged 4. 4 is more than 3, so the weight goes up 2.5%.

**What is the one-rep max formula?**
Epley: `weight × (1 + reps / 30)`. For 100 kg × 5 reps: 100 × 1.1667 = 116.67 kg.

**How are macros calculated?**
`grams eaten ÷ serving size × value per serving`. If 100 g has 165 kcal, 180 g has 297 kcal.

**Why Next.js?**
Pages and API live in one project and one language, so there is one thing to deploy.

**Why MongoDB? Is it a good fit?**
It has a free hosted plan, stores flexible documents and works with Prisma. The trade-off is that this data has many relations, which a SQL database enforces by itself. Here Prisma handles the relations and cascading deletes.

**What is Prisma?**
An ORM. You describe models in `schema.prisma` and it generates typed functions such as `prisma.user.findUnique`.

**Why does the app need a MongoDB replica set?**
MongoDB only supports transactions on a replica set. A transaction means that either all the writes succeed or none do.

**What is a JWT?**
A signed token with the user's id and an expiry date. The server can tell if it was changed. It is signed, not encrypted, so it should never hold secrets. Here it lasts 7 days.

**Why keep it in an HTTP-only cookie?**
JavaScript on the page cannot read the cookie, so a script injected into the page cannot steal the token. `sameSite: "lax"` also helps against cross-site request forgery.

**Why hash passwords instead of encrypting them?**
A hash cannot be turned back into the password. bcrypt adds a random salt and is slow on purpose, which makes guessing expensive.

**What is the difference between authentication and authorization?**
Authentication is who you are (login). Authorization is what you may do (roles and permissions).

**Why check permissions in both `proxy.ts` and `route.ts`?**
`proxy.ts` keeps people off pages they should not open. `route.ts` protects the data, because someone can call an API without opening a page. The API check reads roles from the database every time, so a changed role takes effect there at once.

**What do 401, 403, 404, 409 and 422 mean?**
Not signed in, not allowed, not found, conflict (such as an email already used), and invalid input.

**Is it secure against injection?**
Requests are checked with Zod and queries go through Prisma instead of being built from text. React escapes text before showing it, which helps against XSS.

**What is TanStack Query for?**
It loads data from the API, caches it, handles loading and error states, and reloads after a change.

**What is `"use client"`?**
It marks a component that runs in the browser as well, needed for clicks, forms and state. Without it, a component runs only on the server.

**How was it tested?**
`scripts/smoke-test.mjs` signs in as each role and calls the API, including things that role must not be able to do. There are no unit tests.

**What are the limits, and what would you add?**
No password reset, email verification or login rate limiting. Payments are not connected: plan requests are approved by an admin. The demo logins are public on purpose. "Today" follows UTC, not each user's time zone.

## 7. Small changes you may be asked to make

With `npm run dev` running, the page updates when you save.

| Change | Where |
| --- | --- |
| Home page headline | `src/app/page.tsx`, search for `Put more` |
| Main colour | `src/app/globals.css`, change `--heat-orange` (buttons, blocks) and `--primary` (coloured text) in both themes |
| Weight step, such as 2.5% to 5% | `src/lib/progression.ts`, `percent` |
| Default calories for new users | `src/app/api/auth/register/route.ts`, `caloriesTarget` |
| Minimum password length | `src/lib/validators.ts`, both `passwordRules` and `passwordSchema` |
| How long a login lasts | `src/lib/auth.ts`, `sessionSeconds` |
| How many foods a search returns | `src/app/api/foods/route.ts`, `take` |
| A menu item | `src/lib/access-control.ts`, `appNavItems` |

**Adding a field to a model:** add it to `prisma/schema.prisma`, stop the app, run `npx prisma generate`, add it to the matching schema in `src/lib/validators.ts`, use it in the API route, then add an input on the page. Make it optional with `?`, because existing records will not have it.

**Undo an edit you have not committed:** `git checkout -- path/to/file`

## 8. Every file

### Project root

| File | What it does |
| --- | --- |
| `package.json` | Libraries and `npm run` commands |
| `package-lock.json` | Exact library versions, generated |
| `.env.example` | Template for the secret settings. The real `.env` is never uploaded |
| `.gitignore` | Files git leaves out |
| `next.config.ts` | Next.js settings, including shipping Prisma's engine to Netlify |
| `netlify.toml` | Build settings for Netlify |
| `prisma.config.ts` | Tells Prisma where the schema and seed are |
| `tsconfig.json` | TypeScript settings, including the `@/` shortcut for `src/` |
| `eslint.config.mjs` | Lint rules |
| `postcss.config.mjs` | Turns on Tailwind |
| `README.md` | Overview and setup |
| `DEPLOYMENT.md` | How it is deployed |
| `VIVA_GUIDE.md` | This guide |
| `AGENTS.md`, `CLAUDE.md` | Notes for AI coding tools |
| `docs/` | Longer notes: `access-control-subscriptions.md`, `api.md`, `issues-addressed.md`, `manual-testing.md`, `schema.md`, `seed-data.md` |

### Database and scripts

| File | What it does |
| --- | --- |
| `prisma/schema.prisma` | All 35 models and how they relate |
| `prisma/seed.ts` | Clears the database and loads roles, permissions, plans, foods, exercises and demo accounts |
| `scripts/local-db.mjs` | Runs MongoDB on your own computer |
| `scripts/smoke-test.mjs` | API and permission tests |

The models by topic:

| Topic | Models |
| --- | --- |
| Users and access | `User`, `Role`, `Permission`, `UserRole`, `RolePermission`, `AthleteProfile` |
| Subscriptions | `SubscriptionPlan`, `UserSubscription`, `SubscriptionRequest`, `SubscriptionApprovalRequest` |
| Body and food | `BodyMetric`, `FoodItem`, `NutritionTarget`, `DailyNutritionLog` |
| Programs | `Exercise`, `MesocycleTemplate`, `MesocycleWeek`, `WorkoutDayTemplate`, `TemplateExercise`, `UserMesocycle` |
| Workouts | `WorkoutSession`, `SessionSet`, `PersonalRecord`, `MuscleGroupVolume`, `AlgorithmAdjustment` |
| Coaching | `CoachClientRelationship`, `CoachDietPlan`, `DietPlanDayCompletion`, `CoachWorkoutPlan`, `CoachWorkoutPlanExercise`, `CoachWorkoutPlanCardio`, `AssignedWorkoutCompletion`, `CoachReport`, `CoachNote`, `CoachAssignedTask` |

`UserRole` joins users to roles and `RolePermission` joins roles to permissions. Both are many-to-many. A mesocycle is a training program lasting several weeks.

### Shared logic: `src/proxy.ts` and `src/lib/`

| File | What it does |
| --- | --- |
| `src/proxy.ts` | Runs before protected pages and redirects anyone who should not be there. Older Next.js versions call this middleware |
| `route.ts` | Wraps every API handler with login, permission and error checks |
| `auth.ts` | Password hashing, tokens, cookies, loading the signed-in user |
| `auth-cookie.ts` | The cookie's name |
| `access-control.ts` | Which pages and menu items each role gets |
| `permissions.ts` | Coach consent, food management and staff role checks |
| `api.ts` | Reads and validates JSON, sends success and error replies |
| `client-api.ts` | The function pages use to call the API |
| `session.ts` | React hooks: `useMe`, `useSignIn`, `useSignOut` |
| `prisma.ts` | One shared database connection |
| `create-prisma-client.ts` | Creates that connection and stores calendar dates as midnight UTC |
| `validators.ts` | All Zod input rules |
| `nutrition.ts` | Macro calculation and diet plan completion |
| `progression.ts` | The next-weight rule |
| `prs.ts` | The one-rep max formula |
| `adaptive-engine.ts` | Finishes a workout: saves records, suggestions and weekly volume |
| `assigned-workouts.ts` | Coach workout plans, and whether a client completed one |
| `subscriptions.ts` | Changes a user's plan and roles together |
| `barcodes.ts` | Stops two foods sharing a barcode |
| `demo-accounts.ts` | The demo logins shown on the login page |
| `theme.ts` | Applies the saved theme before the page appears |
| `utils.ts` | Small helpers: joining CSS classes, number format, today's date |

### Components: `src/components/`

| File | What it does |
| --- | --- |
| `app-shell.tsx` | Sidebar, phone menu and tab bar around signed-in pages |
| `public-nav.tsx` | Header and footer of public pages |
| `brand.tsx` | Logo |
| `providers.tsx` | Sets up TanStack Query |
| `demo-logins.tsx` | One-click demo buttons |
| `theme-toggle.tsx` | Light and dark button |
| `charts.tsx` | Trend, volume and macro charts |
| `gauge.tsx` | The calorie ring |
| `stat-card.tsx` | A number with a label |
| `legal-page.tsx` | Layout for the privacy and terms pages |
| `home/bar-loader.tsx` | The barbell you can load on the home page |
| `home/lift.tsx` | The scrolling lift section |
| `home/next-set.tsx` | Lets visitors try the next-weight rule |
| `ui/` | Basic building blocks: `badge.tsx`, `button.tsx`, `card.tsx`, `dialog.tsx`, `dropdown-menu.tsx`, `field.tsx`, `input.tsx`, `progress.tsx`, `table.tsx`, `tabs.tsx` |

### Pages: `src/app/`

Files that apply to the whole site:

| File | What it does |
| --- | --- |
| `layout.tsx` | The frame around every page: fonts, title, theme |
| `globals.css` | Colours, themes and animations |
| `error.tsx`, `not-found.tsx` | Error page and 404 page |
| `icon.svg` | Browser tab icon |
| `opengraph-image.png`, `opengraph-image.alt.txt` | Preview picture for shared links, and its description |
| `robots.ts`, `sitemap.ts` | Information for search engines |

Public pages (each is a `page.tsx` in the folder named):

| Address | What it shows |
| --- | --- |
| `/` | Home page (`src/app/page.tsx`) |
| `/login`, `/register` | Sign in, sign up |
| `/coaching`, `/subscriptions` | Coaching information, plans |
| `/payment` | Says payments are not available |
| `/privacy`, `/terms` | Legal pages |

Athlete pages:

| Address | What it shows |
| --- | --- |
| `/onboarding/athletic-profile` | First-time profile form |
| `/dashboard` | Today at a glance |
| `/nutrition` | Food search, meal log, own foods |
| `/training` | Programs, assigned workouts, history |
| `/training/new` | Log a separate workout. It is saved, without a next-weight suggestion |
| `/training/log-workout` | Same page as `/training/new` |
| `/training/session/[sessionId]` | Log sets during a program workout |
| `/training/sessions/[sessionId]` | A saved workout |
| `/training/sessions/[sessionId]/edit` | Edit a saved workout |
| `/training/assigned` | Workouts from the coach |
| `/training/assigned/[planId]` | One assigned workout |
| `/training/assigned/[planId]/start` | Do it and submit the results |
| `/assigned-exercises` | Same page as `/training/assigned` |
| `/assigned-diet` | Diet plan from the coach |
| `/analytics` | Charts and records |
| `/profile` | Details, weight history, password |
| `/profile/subscription` | Current plan and upgrade request |

Coach pages:

| Address | What it shows |
| --- | --- |
| `/coach` | Coach dashboard |
| `/coach/clients`, `/coach/clients/[clientUserId]` | Client list, one client |
| `/coach/clients/[clientUserId]/notes`, `.../workout-plans` | That client's notes and plans |
| `/coach/diet-plans`, `.../[planId]`, `.../[planId]/edit` | Diet plans: list, view, edit |
| `/coach/workout-plans`, `.../[planId]`, `.../[planId]/edit` | Workout plans: list, view, edit |
| `/coach/reports`, `.../[reportId]`, `.../[reportId]/edit` | Reports: list, view, edit |
| `/coach/notes`, `.../[noteId]`, `.../[noteId]/edit` | Notes: list, view, edit |
| `/coach/profile` | The coach's own account |

Admin pages:

| Address | What it shows |
| --- | --- |
| `/admin` | Overview and management |
| `/admin/users` | Same page as `/admin` |
| `/admin/users/[userId]`, `.../edit` | One user, and changing their role |
| `/admin/roles`, `/admin/permissions` | Roles and what they allow |
| `/admin/foods`, `/admin/exercises` | Food and exercise lists |
| `/admin/subscriptions` | Approve or reject plan requests |
| `/admin/analytics` | Site numbers |
| `/schema` | Database overview |
| `/admin/schema` | Same page as `/schema` |
| `/admin/profile` | The admin's own account |

### API: `src/app/api/`

Each address is a `route.ts` in the folder of the same name. GET reads, POST creates, PATCH changes, DELETE removes.

**Login and accounts**

| Address | Methods | Who can call it |
| --- | --- | --- |
| `/api/auth/login` | POST | anyone |
| `/api/auth/logout` | POST | anyone |
| `/api/auth/me` | GET | signed in |
| `/api/auth/register` | POST | anyone |

**Profile**

| Address | Methods | Who can call it |
| --- | --- | --- |
| `/api/body-metrics/[metricId]` | PATCH, DELETE | `workout:log_session` |
| `/api/body-metrics` | GET, POST | GET: signed in; POST: `workout:log_session` |
| `/api/onboarding/athletic-profile` | POST | signed in |
| `/api/profile/change-password` | POST | signed in |
| `/api/profile` | GET, PATCH | signed in |

**Subscriptions**

| Address | Methods | Who can call it |
| --- | --- | --- |
| `/api/subscription/me` | GET | signed in |
| `/api/subscription/request` | POST | signed in |
| `/api/subscription/requests/me` | GET | signed in |

**Dashboard and analytics**

| Address | Methods | Who can call it |
| --- | --- | --- |
| `/api/adaptive/recommendations` | GET | `adaptive:access_engine` |
| `/api/analytics/training-volume` | GET | signed in |
| `/api/dashboard` | GET | signed in |
| `/api/personal-records` | GET | `workout:log_session` |

**Food and meals**

| Address | Methods | Who can call it |
| --- | --- | --- |
| `/api/foods/[foodId]` | PATCH, DELETE | `content:submit_food` |
| `/api/foods` | GET, POST | GET: `nutrition:log_food`; POST: `content:submit_food` |
| `/api/nutrition/assigned-plan/complete` | POST | `nutrition:log_food` |
| `/api/nutrition/assigned-plan` | GET | `nutrition:view_history` |
| `/api/nutrition/logs/[logId]` | PATCH, DELETE | `nutrition:log_food` |
| `/api/nutrition/logs` | GET, POST | GET: `nutrition:view_history`; POST: `nutrition:log_food` |
| `/api/nutrition/summary` | GET | `nutrition:view_history` |
| `/api/nutrition/targets` | GET, POST | GET: `nutrition:view_history`; POST: `nutrition:set_targets` |

**Training**

| Address | Methods | Who can call it |
| --- | --- | --- |
| `/api/assigned-tasks` | GET, PATCH | signed in |
| `/api/exercises` | GET | signed in |
| `/api/mesocycles/[userMesoId]/status` | PATCH | `workout:access_basic` |
| `/api/mesocycles/current` | GET | `workout:access_basic` |
| `/api/mesocycles/history` | GET | `workout:access_basic` |
| `/api/mesocycles/start` | POST | `workout:access_basic` |
| `/api/mesocycles/templates` | GET | `workout:access_basic` |
| `/api/training/assigned/[planId]/complete` | POST | signed in |
| `/api/training/assigned/[planId]` | GET | signed in |
| `/api/training/assigned/[planId]/start` | POST | signed in |
| `/api/training/assigned` | GET | signed in |
| `/api/workouts/history` | GET | `workout:log_session` |
| `/api/workouts/sessions/[sessionId]/complete` | POST | `workout:log_session` |
| `/api/workouts/sessions/[sessionId]` | GET, PATCH, DELETE | `workout:log_session` |
| `/api/workouts/sessions/[sessionId]/sets` | POST | `workout:log_session` |
| `/api/workouts/sessions/start` | POST | `workout:log_session` |
| `/api/workouts/sets/[setId]` | PATCH, DELETE | `workout:log_session` |
| `/api/workouts/standalone` | POST | `workout:log_session` |

**Coach**

| Address | Methods | Who can call it |
| --- | --- | --- |
| `/api/coach/clients/[clientUserId]` | GET | `coach:manage_clients` |
| `/api/coach/clients/[clientUserId]/workout-plans` | GET | `coach:view_client_logs` |
| `/api/coach/clients` | GET | `coach:manage_clients` |
| `/api/coach/diet-plans/[planId]` | GET, PATCH, DELETE | `coach:assign_programs` |
| `/api/coach/diet-plans` | GET, POST | `coach:assign_programs` |
| `/api/coach/notes/[noteId]` | GET, PATCH, DELETE | `coach:manage_clients` |
| `/api/coach/notes` | GET, POST | `coach:manage_clients` |
| `/api/coach/reports/[reportId]` | GET, PATCH | `coach:view_client_logs` |
| `/api/coach/reports` | GET, POST | `coach:view_client_logs` |
| `/api/coach/tasks` | GET, POST, PATCH, DELETE | `coach:assign_programs` |
| `/api/coach/workout-plans/[planId]` | GET, PATCH, DELETE | `coach:assign_programs` |
| `/api/coach/workout-plans` | GET, POST | `coach:assign_programs` |

**Admin**

| Address | Methods | Who can call it |
| --- | --- | --- |
| `/api/admin/analytics` | GET | `admin:view_all_users` |
| `/api/admin/approvals` | GET, PATCH | GET: `admin:view_all_users`; PATCH: `admin:assign_roles` |
| `/api/admin/coach-assignments` | GET, POST | GET: `admin:view_all_users`; POST: `admin:assign_roles` |
| `/api/admin/content` | GET, POST, PATCH, DELETE | GET: `admin:view_all_users`; POST, PATCH, DELETE: `admin:manage_food_db` |
| `/api/admin/exercises/[exerciseId]` | GET, PATCH, DELETE | GET: `admin:view_all_users`; PATCH, DELETE: `admin:manage_food_db` |
| `/api/admin/exercises` | GET, POST | GET: `admin:view_all_users`; POST: `admin:manage_food_db` |
| `/api/admin/foods/[foodId]` | GET, PATCH, DELETE | GET: `admin:view_all_users`; PATCH, DELETE: `admin:manage_food_db` |
| `/api/admin/foods` | GET, POST | GET: `admin:view_all_users`; POST: `admin:manage_food_db` |
| `/api/admin/overview` | GET | `admin:view_all_users` |
| `/api/admin/roles/[roleId]/permissions` | PATCH | `admin:assign_roles` |
| `/api/admin/roles/[roleId]` | GET, PATCH | GET: `admin:view_all_users`; PATCH: `admin:assign_roles` |
| `/api/admin/roles` | GET, POST | GET: `admin:view_all_users`; POST: `admin:assign_roles` |
| `/api/admin/schema-summary` | GET | `admin:view_all_users` |
| `/api/admin/subscription-requests/[requestId]` | PATCH | `admin:assign_roles` |
| `/api/admin/subscription-requests` | GET | `admin:view_all_users` |
| `/api/admin/users/[userId]` | GET, PATCH, DELETE | GET: `admin:view_all_users`; PATCH, DELETE: `admin:assign_roles` |
| `/api/admin/users` | GET, POST | GET: `admin:view_all_users`; POST: `admin:assign_roles` |

Some handlers also check who owns the record, such as only letting you edit your own meals.

## 9. If something breaks

| Problem | Fix |
| --- | --- |
| Live site is slow the first time | Wait a few seconds and reload. Open it before the viva starts |
| "Today" shows no meals | `npm run db:seed`, or log a meal live |
| A demo login fails | Someone may have changed it. `npm run db:seed` resets it |
| `DATABASE_URL` not found | `.env` is missing. Copy it from `.env.example` and fill it in |
| Cannot reach the database | Check the internet. On Atlas, check that Network Access allows your address |
| Port 3000 is in use | Next.js picks another port. Use the address it prints |
| `EPERM ... query_engine` while building | Stop `npm run dev` and Prisma Studio, then build again |
| No internet at all | Run `npm run db:local`, point `DATABASE_URL` at it, then push and seed. Set this up beforehand |
