# Seed Data

## Users

- `demo@ironforge.dev` / `the DEMO_PASSWORD value` / `free_user`
- `premium@ironforge.dev` / `the DEMO_PASSWORD value` / `premium_user`
- `coach@ironforge.dev` / `the DEMO_PASSWORD value` / `coach`
- `admin@ironforge.dev` / `the DEMO_PASSWORD value` / `admin`

`npm run db:seed` is destructive: it deletes and recreates demo data. Do not run it against a database that contains real users.

Only normal/premium athlete accounts receive personal fitness tracking data. Coach and admin accounts are strict management accounts and are not seeded with personal calories, macros, workouts, mesocycles, food logs, or body metrics.

Athlete demo accounts include:

- Nutrition targets
- Today meal logs
- Historical nutrition logs
- Body metric trend data
- An active mesocycle
- Completed workout sessions
- Session sets
- Estimated 1RM personal records
- Muscle group volume
- Algorithm adjustment recommendations

## Roles

`free_user`, `premium_user`, `coach`, `content_creator`, `moderator`, `admin`.

## Subscription Plans

- `free` -> allows `free_user`
- `premium` -> allows `free_user`, `premium_user`
- `coach_pro` -> allows `coach`
- `creator` -> allows `content_creator`
- `moderator` -> allows `content_creator`, `moderator`
- `admin_internal` -> allows `admin`

Each seeded account has an active `UserSubscription` record. Admin upgrades update both the user's subscription fields and role assignments.

## Permissions

Nutrition, workout, adaptive engine, coach, content submission, moderation, and admin permissions are seeded exactly as described in the project brief. Admin receives all permissions.

## Foods

Twenty-plus verified foods are seeded, including chicken breast, rice, whey isolate, Greek yogurt, oats, eggs, salmon, lean beef, sweet potato, avocado, olive oil, beans, cottage cheese, tuna, bagels, almonds, turkey, and pasta.

## Exercises

Twenty-plus exercises are seeded across chest, quads, hamstrings, lats, upper back, shoulders, arms, calves, glutes, and abs. Examples: Barbell Bench Press, Back Squat, Romanian Deadlift, Lat Pulldown, Pull Up, Seated Cable Row, Overhead Press, Hack Squat, Hip Thrust.

## Templates

- Iron Design Upper/Lower Hypertrophy 6 Week
- Beginner Full Body Strength 4 Week

Each template includes weeks, day templates, and exercise prescriptions with sets, rep ranges, rest ranges, and RIR targets.

## Demo Workflow Data

The free and premium athlete accounts receive nutrition targets, body metrics over time, meal logs, active mesocycles, completed workout sessions with sets, personal records, muscle group volume, and algorithm adjustments.

The coach user has:

- An active fully consented relationship with the premium user.
- An active partially consented relationship with the free demo user.
- An active coach diet plan for the premium user with completed nutrition tracking.
- Trackable assigned workout plans for the premium user.
- A seeded coach report with View/Edit coverage.
- Coach notes for seeded clients.

The admin user has platform management data only. The seed also includes a pending authenticated subscription request from the free demo user for admin approval/rejection testing.
