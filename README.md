# IronForge

Meal logging, workout tracking and coaching in one web app. Athletes log food and training, coaches assign plans to clients who agree to share, and admins manage users and content.

**Live site:** https://ironforge-fitness-app.netlify.app

Based on [ironforge-ai-fitness-platform](https://github.com/abdullahhrajpoot/ironforge-ai-fitness-platform) by Abdullah Hassan. This version moves the database from PostgreSQL to MongoDB, the hosting from Vercel to Netlify, and has a new design and a smaller backend.

**Built with** Next.js, TypeScript, Tailwind CSS, Prisma 6, MongoDB, TanStack Query and Recharts.

## Run it locally

You need Node.js 22.

```bash
npm install
cp .env.example .env
```

Edit `.env`: set a long random `JWT_SECRET` and choose a `DEMO_PASSWORD`. Then start a local MongoDB and leave it running. The first run downloads MongoDB, which is close to 900 MB.

```bash
npm run db:local
```

In a second terminal:

```bash
npm run db:push
npm run db:seed
npm run dev
```

Open http://localhost:3000. To use MongoDB Atlas instead, put its connection string in `DATABASE_URL` and skip `db:local`.

`db:seed` clears the database before adding demo data.

## Demo accounts

Click one on the login page to sign straight in. The live site uses the password `password123`. For the buttons to work locally, set `DEMO_PASSWORD="password123"` before seeding, or change it in `src/lib/demo-accounts.ts`.

| Email | Role |
| --- | --- |
| `demo@ironforge.dev` | Free athlete |
| `premium@ironforge.dev` | Premium athlete |
| `coach@ironforge.dev` | Coach |
| `admin@ironforge.dev` | Admin |

## Check it

With the app running, `npm run test:smoke` signs in as each role and exercises the API, including permission checks. It creates a few records and removes them again.

## Notes on MongoDB

- Prisma is pinned to version 6, which has the MongoDB connector this app uses.
- Transactions need a replica set. Atlas and `db:local` both provide one.
- Date-only fields are stored as midnight UTC. `src/lib/create-prisma-client.ts` handles this.

For a tour of every file and common questions, see [docs/VIVA_GUIDE.md](docs/VIVA_GUIDE.md). Every other guide lives in `docs/` too, including [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
