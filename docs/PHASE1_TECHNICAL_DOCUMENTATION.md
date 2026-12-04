# E-Read AI — System and Deployment Documentation

## System overview

E-Read AI is a shared web and Android e-library. Both frontends use one Express REST API; the API uses Supabase PostgreSQL for online accounts, books, favorites, My Library records, download history, and assistant audit logs. The Android app packages the same web client with Capacitor.

## Architecture

```mermaid
flowchart LR
  Android[Android / Capacitor] -->|HTTPS + app JWT| API[Express REST API]
  Web[Web SPA] -->|HTTPS + app JWT| API
  API --> Auth[Authentication, roles, quotas]
  API --> Agent[Embedded catalog assistant]
  Auth --> Supabase[(Supabase PostgreSQL)]
  Agent --> Supabase
```

Supabase service-role credentials stay on the backend. Row-level security is enabled and there are no direct client table policies; clients use the API, which owns validation and authorization.

## Requirements coverage

| Requirement | Implementation |
|---|---|
| At least 200 unique books | 230 unique title-author entries seeded from Project Gutenberg public-domain catalog metadata |
| Guest mode, maximum 5 downloads | Signed guest session, server quota, and atomic Supabase RPC; repeat downloads of the same book are free |
| Registered mode, maximum 10 downloads | bcrypt-hashed passwords, JWT session, and server quota |
| Registration, login, logout | REST auth routes; logout clears the client token |
| Search and filters | Catalog search supports title, author, and category |
| Book details and legal downloads | Book detail API; HTTPS Project Gutenberg text links with public-domain metadata |
| Embedded assistant in web and Android | Shared in-app chat UI with server-side catalog tools |
| My Library and favorites | Account-linked Supabase tables, available on either platform |
| Synchronized user/download information | Shared remote database |
| Website administrator dashboard | Admin role, usage stats, and catalog create/edit/delete routes |
| Shared REST API | Express API used by both clients |
| Cybersecurity/testing/DevOps | bcrypt, signed JWT, role checks, rate limiting, Helmet, input validation, Supabase RLS, SQL migration, Docker, and CI tests/build |

## Supabase setup

1. Create a Supabase project.
2. Execute `backend/supabase/migrations/202612040001_initial_schema.sql` in the Supabase SQL Editor.
3. Configure `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `JWT_SECRET` as backend environment variables. Keep the service-role key and JWT secret server-side.
4. Configure `ADMIN_EMAIL` and `ADMIN_PASSWORD` (at least 12 characters), then run `npm run seed:supabase` from `backend/`. This imports the catalog and creates or resets the designated administrator.
5. Deploy the Dockerized Express app with `NODE_ENV=production` and the Supabase/JWT variables. The same service hosts the web app and `/api`.
6. Point `window.ELIBRARY_ANDROID_API_BASE_URL` in `backend/public/api-config.js` at the deployed HTTPS API ending in `/api`; run `npm run android:sync` and rebuild Android.

The repository does not contain cloud credentials and cannot create/deploy a Supabase project without the owner's Supabase and hosting accounts. Until those setup and deployment steps are completed, the public web/Android deployment is not live on Supabase.

## Database

- `users`: account data, bcrypt password hashes, and admin/user role.
- `guest_sessions`: guest identity records.
- `books`: public-domain book metadata and authorized HTTPS download links; title-author pairs are unique.
- `favorites`, `library`: per-user saved titles.
- `downloads`: one owner (user or guest) per record; unique per owner/book.
- `ai_tool_logs`: assistant tool-call audit records.
- `search_catalog`: server-side title/author/category search function.
- `record_book_download`: transaction-safe quota check and download record write, serialized by account/session.

SQLite remains the local development/test database when Supabase environment variables are absent. Production startup requires Supabase configuration and does not fall back to a local database.

## Embedded assistant

The shared chat client calls `/api/ai/chat`. Server tools support catalog search, details, comparisons, recommendations, and a user-confirmed save to My Library. Save confirmation tokens are signed and expire after five minutes. Tool actions and their results are logged. The assistant uses intent matching and catalog tools; a generative LLM is not configured.

## Validation and tests

Run `npm test` from `backend/` for the local SQLite API suite. It covers seeded catalog size, authentication, filters, download limits, favorites/library, admin authorization and CRUD, book covers, and assistant actions. GitHub Actions also runs the backend suite and builds the Android debug APK.
