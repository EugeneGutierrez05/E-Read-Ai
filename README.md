# E-Read AI

E-Read AI is a shared web and Android e-library. Both clients use the same Express REST API and Supabase PostgreSQL database for accounts, catalog, favorites, personal libraries, and download history. The embedded catalog assistant operates against that same database.

## Features

- 230 unique Project Gutenberg catalog entries, with HTTPS download links and public-domain license metadata.
- Guest access (up to 5 distinct downloads) and registered accounts (up to 10).
- Search by title, author, and category; book details and legally authorized download links.
- Favorites and My Library synchronized through the account.
- Admin dashboard for catalog management and usage counts.
- Embedded assistant for catalog search, comparisons, recommendations, and user-confirmed library saves.
- Supabase PostgreSQL for online persistence; SQLite remains available for local development and the existing API test suite.

## Run locally with Supabase

1. Create a Supabase project. In its SQL Editor, run [`backend/supabase/migrations/202612040001_initial_schema.sql`](backend/supabase/migrations/202612040001_initial_schema.sql).
2. Copy `backend/.env.example` to `backend/.env`. Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, a unique random `JWT_SECRET`, `ADMIN_EMAIL`, and a unique `ADMIN_PASSWORD` (at least 12 characters). Find the project URL and service-role key in the Supabase project's API settings. **The service-role key is server-only; never put it in `backend/public`, Android assets, or a `NEXT_PUBLIC_*`/client variable.**
3. From `backend/`, run:

   ```bash
   npm ci
   npm run seed:supabase
   npm start
   ```

4. Open `http://localhost:3000`. The seed script imports the 230 catalog entries and creates/updates the configured administrator. The API health check is at `/api/health`.

The migration enables row-level security and grants table access only to the backend service role. All client access goes through the Express API, which enforces authorization, role checks, validation, and download quotas. Production mode refuses to start without both Supabase settings and a strong `JWT_SECRET`.

## Deploy online

The repository includes a Render Blueprint in [`render.yaml`](render.yaml). Push the project to the connected GitHub repository, create a new Blueprint in Render from that repository, and apply the `e-read-ai` service. When prompted, set `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in Render's environment settings. Use the same admin email and password used to seed Supabase; choose an email you control before production. Render generates `JWT_SECRET`, and `SUPABASE_URL` is set to this project's URL. Never commit `backend/.env` or expose the service-role key to the website or Android app.

The Supabase catalog and administrator for this project have already been seeded. The `/api/health` check reports the database connection and book count. The Blueprint uses Render's free web-service plan, which may sleep when idle and have a cold start. Set `PORT` only if the host requires it.

The website uses the same-origin `/api` path. For Android, set `window.ELIBRARY_ANDROID_API_BASE_URL` in [`backend/public/api-config.js`](backend/public/api-config.js) to the deployed HTTPS API URL ending in `/api`, then from the repository root run `npm ci` and `npm run android:sync`. Rebuild/reinstall Android after changing that URL. For a local Android emulator, use `http://10.0.2.2:3000/api`; use your computer's LAN IP for a physical device on the same network.

Render needs access to the pushed repository to build and deploy it. This workspace has not yet been pushed or deployed, so the website/API do not have a public URL yet. After Render deploys, update the Android API URL as described above.

## Local development and tests (SQLite)

Without Supabase variables, the backend uses a local SQLite database and seeds it automatically. From `backend/`:

```bash
npm ci
npm test
npm start
```

Open `http://localhost:3000`. The local development administrator is `admin@elibrary.local` / `Admin@12345`; do not use these credentials in a deployment. Use `DB_PATH` to choose another local SQLite file.

## Android

1. Set the API URL in `backend/public/api-config.js` (local or deployed).
2. From the repository root run `npm ci` and `npm run android:sync`.
3. Open `android/` in Android Studio (JDK 21) and build/run the app. A debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.

## AI assistant note

The embedded assistant uses server-side catalog tools and lightweight intent matching. It searches, compares, recommends, and can prepare a My Library save that requires explicit user confirmation. It is not connected to a generative LLM provider.
