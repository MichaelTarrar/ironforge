# Deploying to Render with MongoDB Atlas

## 1. Database

1. Create a free cluster in MongoDB Atlas.
2. Under **Database Access**, add a user with read and write access.
3. Under **Network Access**, allow your own address and the outbound addresses Render lists for your service.
4. Copy the connection string and add a database name: `mongodb+srv://USER:PASSWORD@HOST/ironforge?retryWrites=true&w=majority`.

Create the indexes and demo data from your own machine, with `DATABASE_URL` and `DEMO_PASSWORD` set in `.env`:

```bash
npm run db:push
npm run db:seed
```

`db:seed` **deletes everything in the database first**. Only run it on a new or demo database.

## 2. Web service

In Render choose **New > Blueprint** and pick this repository. `render.yaml` sets the build and start commands and generates `JWT_SECRET`. Render asks for `DATABASE_URL`: paste the Atlas connection string there and never commit it.

Free services sleep when idle, so the first visit after a quiet spell is slow.
