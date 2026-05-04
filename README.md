# IronForge AI Fitness Platform

Enterprise-style fitness MVP built with Next.js App Router, TypeScript, Tailwind CSS, Prisma, PostgreSQL, JWT auth, Zod validation, React Hook Form, TanStack Query, Framer Motion, Lenis, lucide-react, and Recharts.

## What It Does

- Registers users with a default `free_user` role and default `AthleteProfile`.
- Authenticates with JWT plus bcrypt password hashing.
- Resolves RBAC permissions before protected route operations.
- Checks ownership or active coach-client consent before coach data access.
- Logs foods with frozen calories/protein/carbs/fat at log time.
- Starts mesocycles, starts sessions, logs sets, completes workouts, estimates PRs, and stores adaptive recommendations.
- Ships demo roles, users, foods, exercises, mesocycle templates, workout data, body metrics, coach relationships, and admin access.

## Setup

```bash
npm install
npm run db:generate
```

Create the database if it does not exist:

```bash
psql -U postgres -d postgres -f scripts/init-db.sql
```

The app expects:

```env
DATABASE_URL="postgresql://postgres:Abdullah%4035202@localhost:5432/ironforge_fitness?schema=public"
JWT_SECRET="replace-this-with-a-long-local-secret-for-development"
NEXT_PUBLIC_APP_NAME="IronForge AI Fitness"
```

The secret-bearing `.env` file is ignored by git. `.env.example` documents the local values.

## Database

```bash
npm run db:push
npm run db:seed
npm run db:studio
```

`db:push` syncs the Prisma schema. `db:seed` creates demo users, permissions, foods, exercises, training templates, body metrics, session history, PRs, and coach-client consent.

## Run

```bash
npm run dev
```

Production-style check:

```bash
npm run build
npm run start -- -p 3002
```

## Demo Accounts

- `demo@ironforge.dev` / `Password123!` / `free_user`
- `premium@ironforge.dev` / `Password123!` / `premium_user`
- `coach@ironforge.dev` / `Password123!` / `coach`
- `admin@ironforge.dev` / `Password123!` / `admin`

## Quality

```bash
npm run lint
npm run build
npm run test:app
```

Endpoint verification performed locally against the built server: login, dashboard, food search, meal logging, nutrition summary, session start, set logging, workout completion, and adaptive recommendation creation.

## Docs

- `docs/schema.md`: full schema reference.
- `docs/api.md`: route, permission, request, and response guide.
- `docs/issues-addressed.md`: issue-by-issue before/fix/after/testing ledger.
- `docs/seed-data.md`: seeded roles, users, templates, foods, and exercises.
- `docs/manual-testing.md`: first-time tester walkthrough covering UI flows, permissions, expected behavior, and failure checks.
- `docs/access-control-subscriptions.md`: RBAC, subscription hierarchy, admin controls, and app-layer row access context.
- `DEPLOYMENT.md`: Vercel + Neon deployment steps.

## Auth Note

The API sets an httpOnly development cookie and returns the JWT. The UI stores the token in localStorage for simple local testing; production should rely on httpOnly cookies and CSRF-aware mutations.
