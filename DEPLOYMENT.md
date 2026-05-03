# IronForge Vercel + Neon Deployment

This app uses Next.js App Router API route handlers under `src/app/api/**/route.ts`. There is no separate Express backend to deploy.

## 1. Commit And Push To GitHub

```bash
git status
git add .
git commit -m "Prepare IronForge for Vercel and Neon"
git branch -M main
git remote add origin <your-github-repo-url>
git push -u origin main
```

If the remote already exists:

```bash
git remote -v
git push origin main
```

## 2. Import In Vercel

1. Go to Vercel.
2. Choose `Add New Project`.
3. Import the GitHub repository.
4. Framework preset: `Next.js`.
5. Keep the default build command from `package.json`: `npm run build`.
6. Keep the default output settings.

## 3. Add Environment Variables In Vercel

Add these in Vercel Project Settings -> Environment Variables for Production, Preview, and Development as needed:

```text
DATABASE_URL=<paste the Neon production connection string here>
JWT_SECRET=<use-a-long-random-secret-here>
NEXT_PUBLIC_APP_NAME=IronForge AI Fitness
```

Use the Neon direct connection string with SSL enabled. Do not commit the real database password or URL into source-controlled files.

## 4. Deploy

Click `Deploy`. Vercel will run:

```bash
npm install
npm run build
```

The `postinstall` script runs `prisma generate`, and the `build` script also runs `prisma generate && next build`.

## 5. Test The Live App

After deployment:

1. Open the live Vercel URL.
2. Go to `/login`.
3. Login with a seeded demo account:
   - `demo@ironforge.dev` / `password123`
   - `premium@ironforge.dev` / `password123`
   - `coach@ironforge.dev` / `password123`
   - `admin@ironforge.dev` / `password123`
4. Check dashboard, nutrition, training, analytics, coach, and admin pages.

## 6. Prisma Schema Changes

For quick demo/prototype schema sync:

```bash
npx prisma db push
```

For migration-based production workflows:

```bash
npx prisma migrate dev --name change_name
npx prisma migrate deploy
```

## 7. Seeding Warning

The seed script resets demo data by deleting and recreating rows. It is fine for a fresh demo database, but do not run seed again after real users exist unless you intentionally want to reset data.

Seed manually only when appropriate:

```bash
npm run db:seed
```

## 8. API Routing

Frontend code should call relative API routes such as:

```text
/api/auth/login
/api/nutrition/logs
/api/workouts/history
```

Do not use hardcoded `localhost` API URLs for Vercel.
