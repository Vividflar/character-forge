# Deployment

Character Forge runs as three pieces: a **PostgreSQL database** on Neon, the **NestJS API** on Render, and the **React app** on Vercel. Do them in that order, because each one needs a URL from the one before.

> Fill in the placeholders (`<...>`) and the "Issues encountered" table as you go, so this document records what you actually did.

## 1. Database (Neon)

1. Create a **new** Neon project for this app (do not reuse another app's database: the two schemas would clash).
2. Copy the connection string from **Connect**. Turn **Connection pooling off** so the host has no `-pooler` in it (migrations are most reliable on the direct connection). It looks like `postgresql://USER:PASSWORD@ep-xxxx.region.aws.neon.tech/neondb?sslmode=require`.
3. Locally, put it in `api/.env` as `DATABASE_URL`, then create the first migration and **commit it**:
   ```bash
   cd api
   npx prisma migrate dev --name init
   git add prisma/migrations && git commit -m "Add initial migration"
   ```
   The production database is built from the migration files in the repository, so they must be committed.
4. Optional: add the demo data to the live database from your own machine, with the production `DATABASE_URL` in `api/.env`: `npx prisma db seed`.

## 2. API (Render)

Create a **Web Service** from the GitHub repository with these settings:

| Setting | Value |
|---|---|
| Root Directory | `api` |
| Runtime | Node |
| Build Command | `npm install && npx prisma generate && npm run build` |
| Start Command | `npx prisma migrate deploy && npm run start:prod` |
| Health Check Path | `/health` |

Environment variables:

| Variable | Value |
|---|---|
| `DATABASE_URL` | the Neon connection string |
| `JWT_SECRET` | a long random string, different from your local one |
| `CORS_ORIGIN` | your Vercel URL with no trailing slash, e.g. `https://character-forge.vercel.app` (add it after step 3, then redeploy) |
| `NODE_VERSION` | `22` |

Why these commands:

- `npx prisma generate` is in the build because the generated Prisma Client is not committed to git. Without it the app crashes on startup.
- `npx prisma migrate deploy` applies the committed migrations without prompting and never resets data. `migrate dev` is for local development only and must never run in production.
- `npm run start:prod` runs the compiled `node dist/main.js`, not the TypeScript source.

**Check:** open `<your-api-url>/health`. It should return `{"status":"ok"}`. Then open `<your-api-url>/rules/reference` to confirm the rules data is served.

Free-tier note: Render puts a free service to sleep after a while without traffic, and the first request afterwards can take around a minute. Open the API URL a minute before any demo.

## 3. Client (Vercel)

Import the same repository into Vercel:

| Setting | Value |
|---|---|
| Root Directory | `client` |
| Framework Preset | Vite |
| Build Command / Output | `npm run build` / `dist` (the defaults) |
| Environment variable | `VITE_API_URL` = your Render URL, no trailing slash |

`client/vercel.json` sends every path to `index.html`, so deep links such as `/characters/3` still work after a refresh (without it Vercel answers 404, because React Router, not the server, knows those paths).

`VITE_API_URL` is baked in at **build** time. If you change it, trigger a new deployment.

## 4. Connect them and verify

1. Copy the Vercel URL into Render's `CORS_ORIGIN` and redeploy the API.
2. Walk through the app on the live URL:
   - [ ] Home page rolls a random hero
   - [ ] Register, then you land on "My characters" already logged in
   - [ ] Build a character with each of the three ability score methods
   - [ ] The sheet's numbers look right; roll a check; take damage; heal
   - [ ] Refresh on a character's page (deep link): it still loads
   - [ ] Log out, log in again: your characters are still there
   - [ ] A second account cannot open the first account's character (it shows "Character not found")
   - [ ] Print preview shows a clean sheet without navigation or buttons
3. Put both live URLs at the top of `README.md`.

## Issues encountered

| Problem | Cause | Fix |
|---|---|---|
| _(example) Browser console: "blocked by CORS policy"_ | _`CORS_ORIGIN` did not match the Vercel URL exactly (a trailing slash)_ | _Removed the slash and redeployed the API_ |
|  |  |  |

Common problems to look for:

| Symptom | Likely cause |
|---|---|
| API crashes on start: "@prisma/client did not initialize yet" | `npx prisma generate` is missing from the build command |
| API crashes on start with a migration error | No `prisma/migrations` folder in the repo (run `migrate dev` locally and commit it), or `DATABASE_URL` is wrong |
| `P1001: Can't reach database server` | Wrong connection string, or Neon was asleep: retry after a few seconds |
| Site loads but every request fails | `VITE_API_URL` is wrong or missing: fix it and **redeploy** the client |
| Console shows a CORS error | `CORS_ORIGIN` on Render does not exactly match the Vercel URL |
| Refreshing `/characters/3` gives a 404 | `client/vercel.json` is missing from the deployed root directory |
| Login always fails after a deploy | `JWT_SECRET` changed: log in again |
