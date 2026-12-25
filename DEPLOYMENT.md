# Deploying to Netlify with MongoDB Atlas

## 1. Database

1. Create a free cluster in MongoDB Atlas.
2. Under **Database Access**, add a user with read and write access.
3. Under **Network Access**, allow `0.0.0.0/0`. Netlify's free plan has no fixed outbound address, so the database password is what protects the data: use a long random one.
4. Copy the connection string and add a database name: `mongodb+srv://USER:PASSWORD@HOST/ironforge?retryWrites=true&w=majority`.

Create the indexes and demo data from your own machine, with `DATABASE_URL` and `DEMO_PASSWORD` set in `.env`:

```bash
npm run db:push
npm run db:seed
```

`db:seed` **deletes everything in the database first**. Only run it on a new or demo database.

## 2. Web site

In Netlify choose **Add new project > Import an existing project** and pick this repository. `netlify.toml` holds the build settings. Before the first deploy, add two environment variables:

- `DATABASE_URL`: the Atlas connection string. Never commit it.
- `JWT_SECRET`: a long random value, for example from `openssl rand -base64 48`.
