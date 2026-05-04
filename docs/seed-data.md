# Seed Data

## Users

- `demo@ironforge.dev` / `Password123!` / `free_user`
- `premium@ironforge.dev` / `Password123!` / `premium_user`
- `coach@ironforge.dev` / `Password123!` / `coach`
- `admin@ironforge.dev` / `Password123!` / `admin`

Each account is seeded as a fully populated athlete, so the app does not feel empty when switching roles. Every seeded user has:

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
- `coach_pro` -> allows `premium_user`, `coach`
- `creator` -> allows `free_user`, `content_creator`
- `moderator` -> allows `free_user`, `content_creator`, `moderator`
- `admin_internal` -> allows `admin`

Each seeded account has an active `UserSubscription` record. Admin upgrades update both the user's subscription fields and role assignments.

## Permissions

Nutrition, workout, adaptive engine, coach, content submission, moderation, and admin permissions are seeded exactly as described in the project brief. Admin receives all permissions.

## Foods

Twenty-plus verified foods are seeded, including chicken breast, rice, whey isolate, Greek yogurt, oats, eggs, salmon, lean beef, sweet potato, avocado, olive oil, beans, cottage cheese, tuna, bagels, almonds, turkey, and pasta.

## Exercises

Twenty-plus exercises are seeded across chest, quads, hamstrings, lats, upper back, shoulders, arms, calves, glutes, and abs. Examples: Barbell Bench Press, Back Squat, Romanian Deadlift, Lat Pulldown, Pull Up, Seated Cable Row, Overhead Press, Hack Squat, Hip Thrust.

## Templates

- IronForge Upper/Lower Hypertrophy 6 Week
- Beginner Full Body Strength 4 Week

Each template includes weeks, day templates, and exercise prescriptions with sets, rep ranges, rest ranges, and RIR targets.

## Demo Workflow Data

All seeded users receive nutrition targets, body metrics over time, meal logs, active mesocycles, completed workout sessions with sets, personal records, muscle group volume, and algorithm adjustments.

The coach user has:

- An active fully consented relationship with the premium user.
- An active partially consented relationship with the free demo user.
- A pending non-consented relationship with the admin user.
- Coach notes for seeded clients.
