# TRACE Projects — Unified Web Platform

A unified full-stack platform powering the **TRACE Sri Lanka** digital ecosystem (`www.traceprojects.org.lk`). It consolidates all TRACE Sri Lanka web modules into a single **React 19 + Vite 8** frontend (with a shared persistent `SiteLayout`, `TraceNavbar`, and `SiteFooter`) and a single **Node.js + Express 5 + MongoDB** backend.

---

## Platform Modules & Routes

| Module | Route(s) | Description |
| --- | --- | --- |
| **Home** | `/`, `/home` | Overview of the TRACE Sri Lanka innovation ecosystem, impact stats, pillars, spaces network, and global delegation visits. |
| **About Us** | `/about`, `/about-us` | TRACE Sri Lanka story, heritage transformation, six pillars of innovation, governance, and university representatives. |
| **Projects** | `/projects`, `/projects/*` | Showcase of TRACE Sri Lanka flagship projects (Expert City, Speak Up Sri Lanka, Student Founder, Research+, etc.). |
| **Innovation Academy** | `/innovation-academy`, `/innovation-academy/*` | Programs, workshops, facilitators, industry visits, participant portal, notifications, and academy authentication. |
| **EventHub & Spaces** | `/events`, `/events/*`, `/spaces` | Tech event discovery, registrations, QR/email confirmations, hub venue directory, space booking inquiries, and Gemini AI Welcome Agent. |
| **Community** | `/community`, `/community/*` | TRACE Sri Lanka ecosystem directory showcasing corporate, startup, local, international, government, and university partners. |
| **Blog & Latest News** | `/blog`, `/blog/*` | CMS-backed articles, featured news, category filters, search, and Markdown article reader. |
| **Contact** | `/contact` | General and space-booking contact inquiry form with SMTP email notifications. |
| **Legal** | `/terms-and-conditions`, `/privacy-policy` | Terms and Conditions and Privacy Policy documents. |
| **Unified Admin Portal** | `/trace-expert-city-admin/*` | Consolidated portal managing Innovation Academy, Events & Spaces, Blog CMS, and Contact Messages. |

---

## Tech Stack

- **Frontend:** React 19, Vite 8 (Rolldown/Oxc), Tailwind CSS 3, React Router 7, Axios, Lucide React, React Hot Toast, React Markdown, DOMPurify, Oxlint (`--deny-warnings`)
- **Backend:** Node.js (v22 recommended), Express 5, Mongoose 9 (MongoDB Atlas), Zod, JWT (`15m` access + `14d` `httpOnly` refresh cookies), Bcryptjs, Multer, Cloudinary, Nodemailer (SMTP), Helmet, Express Rate Limit, Compression, Pino structured logging (`X-Request-Id` correlation)
- **CI / Deployment:** GitHub Actions (`.github/workflows/ci.yml`, `uptime-ping.yml`), Vercel (Frontend with security headers & API proxy), Render (Backend)

---

## Project Structure

~~~text
frontend/
  src/
    main.jsx         Browser bootstrap
    routes/          URL mapping and navigation
    pages/           Screens grouped by domain, admin and participant
    features/        Domain components, hooks, content and API functions
    layouts/         Page shells
    components/      Shared UI
    services/        Shared API utilities
    assets/brand/    Application fonts, icons and design tokens
    styles/          Shared styles
    data/            Shared content
    seo/             Public metadata and tests
  public/            Static files with permanent URLs
  static-media/      Versioned event and venue images
  scripts/           Build helpers
backend/
  src/
    app.js           Express application
    server.js        HTTP startup and shutdown
    shared/          Auth, storage, validation, middleware and integrations
    modules/         academy, blog, events and research-directory (CommonJS)
  api/index.js       Vercel handler
  storage/uploads/   Ignored local runtime media for events and academy
  scripts/           Maintenance scripts
TRACE_Complete_Branding/  Original design resources
~~~

### Finding a project screen

Start with frontend/src/routes/ProjectsRoutes.jsx. ProjectsPage.jsx handles the project, accelerator and investment lists. ProjectDetailsPage.jsx resolves the slug. Both live in frontend/src/pages/projects. Reusable sections, CSS and project records live in frontend/src/features/projects. The API can override project content.

Keep public routes aligned with frontend/src/seo/metadata.js, frontend/public/sitemap.xml and frontend/vercel.json. The former /Trace_ExpertCity_admin URL redirects to /trace-expert-city-admin through the SPA.

### Media and deployment compatibility

Use backend/src/shared/storage.js for local uploads. Existing files under backend/uploads and backend/public/uploads remain readable. New files go under backend/storage/uploads or ephemeral storage on Vercel. Use configured Cloudinary storage for persistence on ephemeral hosts. Vite maps versioned frontend/static-media images to existing /uploads URLs in development and builds. Keep runtime files outside the frontend.

The root npm lockfile drives workspace installs and CI. The two app lockfiles support independent deployments. When dependencies change, update the workspace lock and the affected standalone lock with npm install --package-lock-only --workspaces=false from that app. The legacy backend/app.js and backend/server.js launchers remain for existing hosts. Use npm start for new deployments.

---

## Getting Started

### Prerequisites

- **Node.js** `v22+` (or `v20.19+` for Vite 8)
- **npm** `v9+`
- **MongoDB Atlas** connection string (or local MongoDB)

### 1. Install Dependencies

```bash
# From the repository root with Node.js 22 and npm 10
npm ci
```

### 2. Configure Environment Variables

Copy the provided `.env.example` templates into local `.env` files (git-ignored):

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

> **Security Note:** Never commit `.env` files or place real credentials, JWT secrets, or admin passwords into source code or documentation.

Key environment variables in `backend/.env`:
- Production requires MONGO_URI, JWT_SECRET, TRUST_PROXY and ADMIN_TOTP_KEYS. See the security configuration below.
- **Sessions:** `JWT_ACCESS_EXPIRES_IN=15m`, `JWT_REFRESH_EXPIRES_IN=14d`
- **CORS:** `CORS_ORIGINS` (comma-separated extra trusted origins, e.g. specific Vercel preview URLs)
- **Email / SMTP:** `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, `CONTACT_TO_EMAIL`
- **Media:** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- **AI Assistant:** `GEMINI_API_KEY`, `GEMINI_MODELS` (comma-separated fallback list)
- **Optional Monitoring:** `SENTRY_DSN` (install `@sentry/node` to activate)

### Session security and rollout

Deploy the frontend and API as a matched release. Keep the previous pair available for rollback. Never mix a cached client expecting JSON tokens with the new API. Existing sessions will require a fresh login. This also affects third-party clients that read tokens from login or refresh responses.

- Set NODE_ENV=production, serve over HTTPS and use the same-origin /api proxy. Confirm it forwards the Origin header and every Set-Cookie header separately. Leave VITE_API_BASE_URL empty for this configuration.
- Configure CORS_ORIGINS with any extra trusted HTTPS origins, separated by commas. Keep the frontend connect-src policy aligned with any custom API domain. Requests that change state with a session cookie require a trusted Origin.
- Events and Academy now use separate HttpOnly cookies, JWT audiences and revocation counters. A session for one module cannot grant access to the other. Existing account records are retained. A password change propagates from Events only when the stored password hashes were already identical. Accounts with independent credentials may need separate resets.
- Before switching traffic, use staging accounts to check login, refresh after access expiry, logout, password recovery, admin permissions, event registration, venue booking and media uploads. Check sample deep links and the browser console for CSP errors. Use a separate staging database and media account.
- Monitor 401, 403 and 5xx rates. If sign-in or core operations regress, stop the rollout and switch both apps back together. Recheck session revocation and require fresh authentication when rolling back. No destructive migration is needed.

### 3. Run Locally

```bash
# Run both backend (:5000) and frontend (:4000) together
npm run dev
```

Or run them separately (`npm run dev` inside `backend/` and `frontend/`).

---

## API Overview

### Core & Health
- `GET /health`, `GET /api/health` — Service & DB health check (includes `X-Request-Id`)

### EventHub & Spaces
- `GET /api/events` — List events
- `GET /api/venues` — List spaces/venues
- `POST /api/registrations` — Register for an event (Zod validated, rate limited)
- `POST /api/venue-bookings` — Request a venue booking (Zod validated, rate limited)
- `POST /api/auth/{login,signup,refresh,logout}` — Unified auth with `httpOnly` cookies
- `POST /api/upload` — Media upload (Cloudinary)
- `POST /api/chat` — Gemini AI Welcome Agent (rate limited)
- `GET /api/settings/hero` — Hero settings

### Blog CMS
- `GET /api/blogs`, `GET /api/blogs/:id` — Public published articles (admin-gated drafts)
- `POST / PUT / DELETE /api/blogs` — Admin blog management

### Innovation Academy
- `GET /api/academy/health` — Academy module health check
- `GET /api/academy/programs`, `GET /api/academy/workshops`, `GET /api/academy/facilitators`
- `POST /api/academy/contact` — Submit contact inquiry (Zod validated, rate limited, SMTP email)
- `POST /api/academy/auth/{login,register,refresh,logout}` — Academy auth with `httpOnly` cookies

---

## Available Scripts

| Location | Command | Description |
| --- | --- | --- |
| Root | `npm test` | Run both suites |
| Root | `npm run lint` | Lint frontend |
| Root | `npm run build` | Build frontend |
| Root | `npm run dev` | Start backend (`:5000`) and frontend (`:4000`) concurrently |
| `backend/` | `npm run dev` | Start backend with Nodemon (`src/server.js`) |
| `backend/` | `npm start` | Start backend in production (`node src/server.js`; `node app.js` also supported) |
| `backend/` | `npm test` | Run backend unit & security tests (`node --test`) |
| `backend/` | `node scripts/migrateUsers.js` | Dry-run user sync across `users` & `academy_users` (pass `--apply` to write) |
| `frontend/` | `npm run dev` | Start Vite dev server on port `4000` |
| `frontend/` | `npm run build` | Build production bundle into `frontend/dist` |
| `frontend/` | `npm run lint` | Run strict Oxlint (`--deny-warnings`) |
| `frontend/` | `npm test` | Run frontend unit tests (`node --test`) |

---

## Deployment

### Backend (Render)
- **Root Directory:** `backend`
- **Build Command:** `npm install`
- **Start Command:** npm start
- **Environment Variables:** Configure all variables from `backend/.env.example` in the Render dashboard.

### Frontend (Vercel)
- **Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Domain:** `www.traceprojects.org.lk`
- **Headers & Proxy:** Configured in `frontend/vercel.json` (HSTS, CSP, `X-Frame-Options`, API/uploads proxy to Render, and SPA rewrites).

## Security rollout checks

Deploy the API and frontend together after a staging check with synthetic data. Retain the previous release pair for rollback. No bulk data update is included.

- Confirm that production uses HTTPS, a strong unique JWT secret, approved browser origins, correct proxy forwarding and working SMTP credentials. Verify the email setup link points to the intended site. Production email failures must be monitored. Password recovery gives the same acknowledgment for registered and unregistered addresses.
- New branch admins receive setup instructions and use the Events password reset form to verify their email within 24 hours. The code expires after 15 minutes. The role becomes active on successful password setup. Privileged login also requires a provisioned authenticator. Resending instructions leaves credentials unchanged. Issue a new invitation after expiry.
- Check each existing branch administrator's exact branch value and assigned permissions against the event and venue records. The server uses manage_events, manage_registrations and manage_spaces. Existing events without a branch remain under central administration. Review previously provisioned Academy admin roles separately. This release leaves stored assignments intact.
- Public event lists and details omit drafts. Management uses GET /api/events/manage/list and GET /api/events/manage/item/:id with a session. Purge public event caches during rollout. Test draft creation, publishing, returning to draft, and signed-out reads.
- Guest inquiries remain separate. Historical Academy inquiries and visits without an account ID require an ownership review before linking them. A matching email alone no longer links them.
- Check image and video uploads in staging with the configured provider. Header checks verify the declared format only. Full decoding and malware scanning are separate controls.
- Test recovery, denied cross-branch reads and writes, and database failure behavior. Event deletion and registration cleanup are separate database operations. Monitor partial failures and reconcile dependent records before retrying.

## Production security configuration

Run `npm run security:check` inside the deployment environment before routing traffic to it. This command checks configuration without connecting to the database or printing credentials. `npm run security:check -- --database` additionally opens read-only TLS connections to the configured database endpoints, pings each database and checks administrator IDs for authenticator configuration. It prints aggregate counts. Use that option only in an authorized environment. The checks cannot verify host firewall rules, backup encryption, administrator possession of authenticators or the actual reverse proxy chain.

1. Set NODE_ENV to production. Render and Vercel deployments also enforce production controls. Generate a fresh, independent JWT_SECRET in the secret manager from 64 random bytes encoded as hex. Never reuse historical example keys. The default access lifetime is 15m and the refresh lifetime is 14d. Supply durations with an explicit s, m, h or d suffix. Access must be between one minute and one hour. Refresh must be longer than access and between five minutes and 30 days.
2. Set TRUST_PROXY explicitly. Use false for a direct connection or a comma-separated list of trusted proxy addresses or CIDRs. A hop count from 1 to 8 is supported only for a verified fixed-length route. The frontend rewrites API traffic to Render. The Render origin can have a different route length from the public frontend. Verify ingress restrictions, header replacement and the client IP seen by the rate limiter for every permitted path before choosing a value. Do not set blanket trust.
3. Use TLS with certificate and hostname verification on the primary and fallback MongoDB connections. Grant the application only its required database privileges. The auth_sessions collection needs read and write access, an expiry index on expiresAt with expireAfterSeconds 0, and an index on scope, userId and descending createdAt. The API attempts to create the indexes on connection. Check for session_index_failure in the deployment logs. Expiration is checked even before the TTL cleanup runs.
4. The admin portal starts with email and password and checks workspace access automatically. Local development allows password-only sign-in with an empty `ADMIN_TOTP_KEYS` map. Production requires MFA. When MFA is configured, the portal asks for a code after password verification.

   Provision a unique authenticator for every administrator, super administrator and branch administrator. A trusted operator must verify each person's identity separately. Generate a unique random 20-byte TOTP secret for each account in a secrets manager. Configure the user's authenticator securely with that seed, six digits, 30-second periods and SHA-1. Store ADMIN_TOTP_KEYS as a JSON object in the backend secret manager. The keys are `events:<user _id>` or `academy:<user _id>` and each value is the corresponding 32-character uppercase Base32 seed without padding. Never send seeds by email, include them in a frontend variable or commit them. Use separate seeds for the two workspaces. Restart all API instances with the same configuration. A missing mapping blocks privileged sign-in when MFA is enabled. An empty map blocks production startup.
5. For new administrators, provision the account ID before their first privileged login. For recovery, independently verify identity, replace the affected seed and restart all instances. Replacing a seed invalidates sessions associated with the old seed. Test MFA with a second authorized operator before switching traffic. Ordinary users do not need an authenticator.
6. This release requires a fresh login. Each login creates an independent server-side session. Reusing a rotated refresh token revokes that device session. Clients must serialize refresh requests across tabs. The admin overview and both profile pages list sessions and can revoke another device. GET /api/auth/sessions and DELETE /api/auth/sessions/:id are also available under /api/academy/auth. Logout affects the current device in the selected workspace. Password changes invalidate prior sessions through the account version.
7. JSON and form bodies default to 64 KB. Auth requests allow 16 KB, chat allows 256 KB and media-bearing editors allow 12 MB. Multipart uploads keep their separate limits. Test representative forms, avatars and editor saves on staging.

The secret-scanning workflow checks the current tree and new changes with a checksum-pinned Gitleaks release. Manual workflow runs also check full history. Investigate historical findings privately and rotate any exposed credentials. Do not paste scan results containing secrets into tickets or logs.
