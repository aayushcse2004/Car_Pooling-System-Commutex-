# CommuteX

An intelligent, dual-mode corridor carpooling and shared mobility platform built with **React 19**, **TypeScript**, **Vite**, **Tailwind CSS v4**, **Node.js / Express**, and **MongoDB / Mongoose**.

CommuteX is pre-seeded for metropolitan IT corridors (Kondapur, HITEC City, Gachibowli, Financial District, Miyapur, Botanical Garden, Cyber Towers, Madhapur, WaveRock, and JNTU) and supports **zero-dependency Simulation Mode** out of the box as well as **MongoDB Connected Mode**.

> **Project at a Glance (Quick Identification)**
> - **What this project is:** A full-stack peer-to-peer commuter carpooling web app (`src/`) + REST API (`server/`) with deterministic corridor matching, $O(n^4)$ constrained route optimization, zero-residual split fare & cancellation math, persistent commuter wallet ledger, booking progression timelines, saved routes & recurring schedules, trusted contacts/SOS workflows, commute circles, expiring trip-share links, carbon tracking, dark mode, and PWA support.
> - **Primary folders:** `src/` (11 lazy-loaded React pages, 11 components/UI primitives, API client, 7 Vitest component tests), `server/` (Express API, 9 domain services, 19 Mongoose models, heuristic route planner, 53 automated API/security/E2E tests), `public/` (PWA manifest + network-first service worker), `docs/` (QA/UX/security/data-cleanup reports & JUnit XML).
> - **Instant Demo Run:** `npm install && npm --prefix server install`, then run `npm run dev:api` and `npm run dev` (runs in deterministic Simulation Mode with zero DB setup required).
> - **Automated Tests:** `npm run test:api` (`53 passed, 0 failed`) | `npm run test:ui` (`7 passed, 0 failed`) | `npm run test:junit` (exports [`docs/junit-results.xml`](docs/junit-results.xml)).

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Problem Statement](#2-problem-statement)
3. [Solution](#3-solution)
4. [Key Features](#4-key-features)
5. [Feature Implementation Status](#5-feature-implementation-status)
6. [Technology Stack](#6-technology-stack)
7. [System Architecture](#7-system-architecture)
8. [Frontend Architecture](#8-frontend-architecture)
9. [Backend Architecture](#9-backend-architecture)
10. [Database Design](#10-database-design)
11. [AI Ride Matching Explanation](#11-ai-ride-matching-explanation)
12. [Multi-Passenger Booking Workflow](#12-multi-passenger-booking-workflow)
13. [Route Optimization](#13-route-optimization)
14. [Split Fare Calculation](#14-split-fare-calculation)
15. [SOS Emergency System](#15-sos-emergency-system)
16. [In-App Chat](#16-in-app-chat)
17. [Notifications](#17-notifications)
18. [Email Verification](#18-email-verification)
19. [Wallet and Payment Architecture](#19-wallet-and-payment-architecture)
20. [Driver Verification Workflow](#20-driver-verification-workflow)
21. [Admin Analytics & Oversight](#21-admin-analytics--oversight)
22. [Carbon Footprint Tracker](#22-carbon-footprint-tracker)
23. [Dark Mode](#23-dark-mode)
24. [PWA Functionality](#24-pwa-functionality)
25. [Docker Setup & Deployment](#25-docker-setup--deployment)
26. [CI/CD Pipeline](#26-cicd-pipeline)
27. [Testing Strategy & Running Tests](#27-testing-strategy--running-tests)
28. [Installation & Local Development Setup](#28-installation--local-development-setup)
29. [Environment Variables](#29-environment-variables)
30. [Database & External Service Configuration](#30-database--external-service-configuration)
31. [API Documentation](#31-api-documentation)
32. [Production Build](#32-production-build)
33. [Troubleshooting](#33-troubleshooting)
34. [Security and Privacy](#34-security-and-privacy)
35. [Current Limitations & Future Enhancements](#35-current-limitations--future-enhancements)
36. [Contribution & License](#36-contribution--license)

---

## 1. Project Overview

CommuteX connects daily commuters traveling along fixed urban corridors so empty seats in private vehicles become shared, cost-splitting rides instead of single-occupancy trips. The platform unifies passenger discovery, driver ride publishing, constrained multi-stop route optimization, transparent cost splitting, in-trip messaging, safety tooling, commute circles, and administrative oversight into a single React + Express codebase.

## 2. Problem Statement

Urban tech corridors suffer from synchronized peak-hour congestion driven heavily by single-occupancy private cars and expensive app-based solo cabs. Existing ad-hoc chat groups lack seat inventory locks, detour guarantees, cost-sharing fairness, identity review queues, or emergency trip-sharing links.

## 3. Solution

CommuteX replaces informal coordination with:
- Deterministic multi-attribute **ride matching** and natural-language search filter extraction.
- A **$O(n^4)$ constrained insertion heuristic** respecting vehicle capacity, pickup-before-dropoff precedence, driver detour limits, and arrival windows.
- Server-enforced **split-fare arithmetic** ($\sum \text{allocated shares} = \text{total fare}$) and time-tiered cancellation refunds.
- Cryptographically hashed **single-use tokens**, HMAC-signed receipts/webhooks, RBAC admin oversight, and dual-mode simulation fallback so evaluators can test locally without external infrastructure.

## 4. Key Features

- **Landing & AI Search Bar:** Interactive corridor search, savings calculator, FAQ, and natural-language filter parser (`/api/ai/parse-query`).
- **Ride Discovery:** Filters for origin, destination, date, minimum seats, max fare, vehicle type (`Sedan`, `EV Sedan`, `Hatchback`, `SUV`), AC, smoking, luggage, women-only, and verified drivers, with List & SVG Interactive Map views plus Safe Public Pickup Hubs.
- **Route Optimization Workbench:** Preset scenarios and interactive custom stop configuration backed by `server/routePlanner.js`.
- **Commuter Dashboards:** Passenger booking/payment/chat/review/share hub, Driver verification/request-decision/manifest desk, and Admin oversight desk.
- **Safety Center & SOS:** Consented trusted contacts, incident/dispute reporting, expiring trip-sharing links (`/?share=<token>`), and SOS trigger with confirmation modal.
- **Wallet, Split Fares & Impact:** Double-entry commuter wallet ledger (`WalletPage`), equal & distance-proportional split calculator, personal sustainability dashboard (`AnalyticsPage`), and Light/Dark theme persistence.

## 5. Feature Implementation Status

| Feature | Status | Notes / Conditions |
| :--- | :---: | :--- |
| AI Ride Matching & NL Filter Parser | **Complete** | Deterministic heuristic scoring (`matchingEngine.js`) & regex/zone parser (`/api/ai/parse-query`); no external LLM dependency. |
| Route Optimization ($O(n^4)$ Heuristic) | **Complete** | Constrained insertion (`routePlanner.js`) with haversine road estimation; live OSRM distance provider is not wired. |
| Split Fare & Cancellation Matrix | **Complete** | Zero-residual equal & distance split + tiered refunds + SHA-256 HMAC receipts (`fareService.js`). |
| Admin Oversight & Audit Trail | **Complete** | Metrics, driver KYC queue, disputes, SOS resolution, audit logs protected by `requireRole('admin', 'moderator')`. |
| Carbon Footprint Tracker | **Complete** | Transparent $0.18\text{ kg }CO_2/\text{km}$ & $0.08\text{ L/km}$ accounting (`carbonService.js`). |
| Dark Mode | **Complete** | Tailwind CSS v4 `@custom-variant dark` + `localStorage` persistence (`commutex.theme`) + system preference detection. |
| Commute Circles & Trip Sharing | **Complete** | Circle CRUD + `/api/circles/:id/join` persistence + `?share=<token>` read-only viewer in `App.tsx`. |
| Multi-Passenger Booking & Timeline | **Complete** | 6-stage progression (`Requested -> Accepted -> Confirmed -> Arriving -> In Transit -> Completed`), atomic Mongoose updates, `CMX-2026-XXXX` references; live concurrent `mongod` load unexecuted locally. |
| Saved Corridors, Favourite Hubs & Recurring Schedules | **Complete** | Persisted in `UserSettings` & `Ride.recurringSchedule`, weekly Commute Calendar on `CommuteCirclesPage`, saved corridors on `PassengerDashboard`. |
| SOS Emergency System | **Partially Complete** | Dual-mode `EmergencyAlert` persistence + `AuditLog` tracking + confirmation flow pass; live SMS dispatch disabled without `TWILIO_*` credentials. |
| Email Verification | **Partially Complete** | Dual-mode `EmailVerificationToken` persistence, 256-bit SHA-256 token hash, single-use check & 120s rate limit pass; live email transport requires `SMTP_*`. |
| Wallet & Payment Integration | **Partially Complete** | Dual-mode `WalletLedger` persistence, double-entry ledger, idempotency replay guard, `/api/wallet/receipt/:txnId` HMAC signatures & Razorpay HMAC verification pass; live Razorpay checkout requires `RAZORPAY_*` keys. |
| Driver Verification | **Partially Complete** | License/RC metadata submission & admin approval/rejection pass; binary document upload storage (e.g. S3) is not implemented. |
| In-App Chat | **Partially Complete** | Booking-scoped REST chat with 6s UI polling & IDOR authorization; Socket.IO push server not installed. |
| Notifications | **Partially Complete** | In-app notification center active; Web Push (`flags.pushNotifications`) disabled pending VAPID setup. |
| PWA Support | **Partially Complete** | `public/manifest.json` & `public/sw.js` registered in `index.html`; requires HTTPS or localhost production run for browser install audit. |
| Docker & CI/CD | **Partially Complete** | `Dockerfile.backend`, `Dockerfile.frontend`, `docker-compose.yml`, and `.github/workflows/ci.yml` configured; live Docker build skipped on audit host (Docker CLI not installed). |
| Automated Testing | **Complete (Local Suite)** | 53 Node tests (`server/*.test.js`), 7 Vitest UI tests (`src/**/*.test.tsx`), `tsc -b --noEmit`, `eslint`, and `vite build` pass; live multi-replica `mongod` & Playwright browser runner not executed locally. |

## 6. Technology Stack

- **Frontend:** React `^19.3.1`, TypeScript `~6.0.3`, Vite `^7.1.6` (`@vitejs/plugin-react`), Tailwind CSS v4 (`tailwindcss`, `@tailwindcss/vite`), `lucide-react` `^0.525.0`.
- **Backend:** Node.js ES Modules, Express `^4.21.2`, Mongoose `^8.24.1`, `jsonwebtoken` `^9.0.2`, `bcryptjs` `^2.4.3`, `helmet` `^8.1.0`, `cors` `^2.8.5`, `express-rate-limit` `^7.5.0`, `dotenv` `^16.4.7`.
- **Testing & Quality:** Node built-in `node --test` runner, ESLint 10 (`typescript-eslint`), TypeScript compiler (`tsc -b`), `npm audit`.
- **Infrastructure:** Docker (multi-stage Node 20 Alpine containers), Docker Compose with `mongo:7`, GitHub Actions.

## 7. System Architecture

```text
+---------------------------------------------------------------+
|                React 19 + TypeScript + Vite UI                |
|  11 Pages • 10 Modals • Tailwind CSS v4 • PWA Service Worker  |
+-------------------------------+-------------------------------+
                                | REST JSON (Authorization: Bearer JWT)
                                v
+---------------------------------------------------------------+
|                    Express 4 Backend API                      |
|  Helmet • CORS • 300 req/15m Rate Limit • Auth & RBAC         |
|  Services: RoutePlanner, Matching, Fare, Wallet, SOS, Carbon  |
+---------------+-------------------------------+---------------+
                | (!MONGODB_URI)                | (MONGODB_URI)
                v                               v
     [Simulation Mode]                  [Connected Mode]
   • Zero external deps               • MongoDB via Mongoose
   • In-memory seeded state           • 19 schemas & indexes
   • Ideal for demos & tests          • Persistent data & TTLs
```

## 8. Frontend Architecture

All UI code resides in `src/`:
- **`src/App.tsx`**: Top-level view switcher, theme state (`commutex.theme`), toast notices, modals, and `?share=<token>` shared trip viewer.
- **`src/context/`**: `AuthContext.tsx` (auto-demo session, `login`, `register`, `switchRole`, `logout`) and `NotificationContext.tsx` (15s notification polling).
- **`src/services/api.ts`**: Typed fetch wrapper using `import.meta.env.VITE_API_URL || '/api'` with bearer token injection (`commutex.token`).
- **`src/pages/`** (11 pages): `LandingPage`, `DiscoveryPage`, `PassengerDashboard`, `DriverDashboard`, `RoutePlannerPage`, `CommuteCirclesPage`, `SafetyCenterPage`, `WalletPage`, `AnalyticsPage`, `SettingsPage`, `AdminDashboard`.
- **`src/components/`** (10 components): `Navbar`, `Footer` (with interactive Privacy/Terms/Guidelines modal), `InteractiveMap`, `AuthModal`, `OfferRideModal`, `RideDetailsModal`, `ChatModal`, `TripShareModal`, `ReviewModal`, `MultiModalModal`.

## 9. Backend Architecture

All API source resides in `server/`:
- **`server/index.js`**: Express app setup, security middleware, dual-mode routes, request-ID logging, error handling, MongoDB connection bootstrap.
- **`server/middleware/auth.js`**: `authenticate` (JWT verification, `disabledAt` check in connected mode, demo fallback in simulation mode), `requireDatabase`, `requireRole`.
- **`server/routePlanner.js`**: Constrained best-feasible insertion heuristic, preset scenarios, coordinate lookup, matrix synthesizer.
- **`server/services/`**: `matchingEngine.js`, `fareService.js`, `walletService.js`, `paymentService.js`, `emergencyService.js`, `emailService.js`, `verificationService.js`, `notificationService.js`, `carbonService.js`.

## 10. Database Design

`server/models.js` defines 19 Mongoose schemas with compound indexes, unique constraints, and TTL indexes:
- `User`, `DriverProfile`, `Ride`, `Booking` (`passenger + idempotencyKey` unique, sparse `activePairKey`), `Payment` (`idempotencyKey` unique)
- `Notification`, `Waitlist`, `CommuteCircle`, `TrustedContact`, `TripShare` (`expires: 0` TTL index)
- `Dispute`, `Review`, `AuditLog`, `AnalyticsEvent`, `ChatMessage`, `UserSettings`
- `WalletLedger`, `EmergencyAlert`, `EmailVerificationToken` (`expires: 0` TTL index)

*Note: `walletService.js`, `emailService.js`, `emergencyService.js`, `UserSettings.savedRoutes/favouriteHubs`, `Booking.stageHistory`, and `Ride.recurringSchedule` all implement dual-mode persistence: clean deterministic in-memory state when `MONGODB_URI` is unset, and full Mongoose collection queries/writes when connected to MongoDB.*

## 11. AI Ride Matching Explanation

`server/services/matchingEngine.js` (`scoreRideMatch`) computes a transparent compatibility ranking and categorizes rides qualitatively for commuters (`Excellent match`, `Good match`, or `Alternative ride`) with explicit bulleted matching reasons (never fabricated AI percentages):
- **Route proximity:** +15 for matching origin, +15 for matching destination (-10 penalty when queried but unmatched).
- **Schedule alignment:** +15 within 15 minutes, +8 within 45 minutes (-10 beyond 45 min).
- **Trust & quality:** +12 if `driverVerified`, +8 if driver has ratings (`ratingsCount > 0`) and average rating $\ge 4.5$.
- **Detour & amenities:** +8 if `maxDetourMinutes` $\le 15$, +6 AC, +10 women-only, +5 luggage, +6 within `maxFare`.
- Returns `{ matchScore, matchLevel, reasons }` explaining each positive match factor.

Additionally, `POST /api/ai/parse-query` parses natural-language commuter queries into structured origin/destination/time/AC/women-only filters using deterministic zone and keyword extraction.

## 12. Multi-Passenger Booking Workflow

1. Driver publishes ride via `OfferRideModal` (`POST /api/rides`).
2. Passenger discovers matching rides (`GET /api/rides`) and selects 1..available seats (`RideDetailsModal` $\to$ `POST /api/bookings`).
3. Connected mode creates a `pending` booking with duplicate active-pair protection (`activePairKey`) and `Idempotency-Key` deduplication. Simulation mode confirms immediately for streamlined demo testing while still enforcing duplicate/capacity guards.
4. Driver accepts or declines via `DriverDashboard` (`PATCH /api/bookings/:id/confirm` with `{ status: 'confirmed' | 'rejected' }`). Connected mode atomically claims the booking and decrements `seatsAvailable` using `findOneAndUpdate` (`$gte`, `$inc`).
5. Cancellation (`PATCH /api/bookings/:id/cancel`) atomically restores seats once and prevents duplicate cancellation calls (`409 Conflict`).

## 13. Route Optimization

`server/routePlanner.js` implements a deterministic **confirmed-first constrained best-feasible insertion heuristic** ($O(n^4)$ worst case for $n$ passengers):
- Accepts either canonical matrix inputs (`locations`, `distanceMatrix`, `durationMatrix`) or UI corridor inputs (`driver: { origin, destination, capacity, maxDetourMinutes }`, `passengers: [{ pickup, dropoff, ... }]`).
- Generates road-factored haversine distance ($1.35\times$ straight line) and travel duration matrices from built-in zone coordinates when explicit matrices are omitted.
- Enforces: vehicle capacity at every stop, pickup-before-dropoff precedence, passenger `maxAdditionalMinutes`, driver `maxDriverDetourMinutes`, and optional `departAtMinute`/`arriveByMinute` windows.
- Computes `fairness` (`balanced` if passenger time spread $\le 10$ min, else `review`) and does not claim infeasibility across all possible heuristics.

## 14. Split Fare Calculation

`server/services/fareService.js` runs server-side allocation calculations (`/api/fares/calculate-split`, `/api/fares/cancellation-estimate`):
- **Equal Split (`calculateEqualSplit`):** Integer floor division with modulo penny remainder distributed across the first $r$ seats, enforcing $\sum \text{shares} = \text{totalFare}$.
- **Distance Split (`calculateDistanceSplit`):** Proportional split weighted by passenger distance (km), with exact remainder balancing so zero cents are lost.
- **Cancellation Refund Matrix:** Driver cancellation = 100% refund; Passenger $>60$ min = 100% refund; $15\text{–}60$ min = 80% refund (20% fee); $<15$ min = 50% refund (50% driver compensation).
- **Receipts (`generateReceipt`):** Issues receipt IDs signed via SHA-256 HMAC.

## 15. SOS Emergency System

- **User Flow (`SafetyCenterPage.tsx`):** Red `Active Trip SOS` button opens a mandatory confirmation modal before calling `POST /api/safety/sos/trigger` to prevent accidental triggers.
- **Incident Dispatch (`emergencyService.js`):** Creates a critical alert record, generates message payloads for consented trusted contacts, logs an `AuditLog` entry when DB is connected, and explicitly sets `providerConnected: false` with a clear notice that real carrier SMS requires `TWILIO_ACCOUNT_SID`.
- **Admin Triage (`AdminDashboard.tsx`):** Restricted to `admin` role (`GET /api/safety/sos/incidents`, `PATCH /api/safety/sos/incidents/:id/resolve`).

## 16. In-App Chat

`ChatModal.tsx` connects Passenger and Driver dashboards to `/api/messages/:bookingId` and `POST /api/messages` using 6-second polling:
- Enforces non-empty trimmed message limits (max 2,000 chars).
- Simulation mode enforces strict `bookingId` filtering (`REG-04`).
- Connected mode verifies that `req.user.id` is the booking's `passenger`, `driver`, or `admin` (`403 Forbidden` otherwise).

## 17. Notifications

`server/services/notificationService.js` creates event-driven notifications on ride publishing and booking confirmation/rejection (`GET /api/notifications`, `PATCH /api/notifications/:id/read`), displayed in the Navbar bell dropdown (`NotificationContext.tsx` polls every 15s). Push notification delivery is disabled (`flags.pushNotifications = false`).

## 18. Email Verification

`server/services/emailService.js` handles verification token lifecycles (`/api/auth/send-verification`, `/api/auth/verify-email`, wired in `SettingsPage.tsx`):
- Generates 32-byte (`256-bit`) random hex tokens and stores only the **SHA-256 digest** with a 24-hour expiration.
- Enforces **single-use consumption** (replaying throws an error) and a **120-second resend cooldown** per user (`429`).
- Provides HTML email templates (`getEmailVerificationTemplate`); physical inbox dispatch awaits `SMTP_*` provider integration.

## 19. Wallet and Payment Architecture

`WalletPage.tsx` integrates with `/api/wallet/balance`, `/api/wallet/add-funds`, `/api/payments/initiate`, `/api/payments/history`, and `/api/payments/refund`:
- Maintains a double-entry credit/debit ledger (`walletService.js`) with `idempotencyKey` replay protection (`SEC-REPLAY-01`).
- Verifies Razorpay order/payment signatures using constant-time `crypto.timingSafeEqual()` over HMAC-SHA256 (`verifyRazorpaySignature`).
- Never collects or stores raw card PANs, CVVs, or banking PINs. Live charges are not enabled without `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`.

## 20. Driver Verification Workflow

- Drivers submit Driving License number, Vehicle Registration (RC), and Vehicle Model via `DriverDashboard.tsx` (`POST /api/verification/submit`), setting status to `pending` (never auto-verified on upload).
- Admins/Moderators review the verification queue (`GET /api/admin/verification-queue`) and approve or reject with reasons (`PATCH /api/admin/verification/:id/decision`). Approved drivers receive `driverVerified: true` on their `User` record in MongoDB.

## 21. Admin Analytics & Oversight

Protected by `authenticate` + `requireRole('admin', 'moderator')`:
- Displays KPIs (`totalUsers`, `verifiedDrivers`, `activeRides`, `pendingVerifications`, `openDisputes`, `co2SavedKg`), Driver KYC queue, Active SOS Escalations, Dispute Resolution cases (`resolved` / `dismissed`), and Security Audit Logs (`/api/admin/audit-logs`).
- Connected mode aggregates live counts via Mongoose `countDocuments()`; simulation mode serves labeled demo metrics.

## 22. Carbon Footprint Tracker

`server/services/carbonService.js` exposes `/api/carbon/summary` and `/api/carbon/calculate-trip`, paired with `AnalyticsPage.tsx`:
- Uses documented constants: **0.18 kg CO₂/km** per avoided solo vehicle km ($\text{distanceKm} \times (\text{occupants} - 1)$), **0.08 L petrol/km**, and **21 kg CO₂/tree-year**.
- Explicitly labels output as corridor estimates rather than telemetry-metered values.

## 23. Dark Mode

- Implemented using Tailwind CSS v4 (`@import "tailwindcss";` + `@custom-variant dark (&:where(.dark, .dark *));` in `src/index.css`).
- Toggleable from the top `Navbar` and `SettingsPage`, persisting to `localStorage.getItem('commutex.theme')` with `prefers-color-scheme: dark` system detection on first load.

## 24. PWA Functionality

- **`public/manifest.json`**: Configures app name, standalone display, theme `#0f172a`, and SVG icons (`/favicon.svg`, `/icons.svg`).
- **`public/sw.js`** (registered in `index.html`): Precaches `/`, `/favicon.svg`, and `/icons.svg`, applies stale-while-revalidate to static same-origin assets, uses **network-first** for `/api/` calls with a structured JSON offline fallback on `GET` failures, and never caches private API mutation responses.

## 25. Docker Setup & Deployment

Multi-stage containers and compose orchestration are configured at the repository root:
- **`Dockerfile.backend`**: Node 20 Alpine, installs production `server/` dependencies via `npm ci --omit=dev`, runs as non-root `node` user, exposes port `5000`, includes `/api/health/live` healthcheck.
- **`Dockerfile.frontend`**: Multi-stage Node 20 Alpine builder (`ARG VITE_API_URL=/api`, runs `npm run build`), serves `dist/` via `serve -s dist -l 5173` as non-root `node` user.
- **`docker-compose.yml`**: Orchestrates `mongodb` (`mongo:7` with persistent `commutex-data` volume & `mongosh` healthcheck), `backend` (`HOST=0.0.0.0`, `NODE_ENV=production`), and `frontend` (`VITE_API_URL: http://localhost:5000/api`).

```bash
# Start full containerized stack
JWT_SECRET="replace-with-a-64-char-random-secret" docker compose up --build -d

# Inspect container health
docker compose ps

# Tear down containers
docker compose down
```

*Note: Docker Engine was not installed on the local audit workstation, so container runtime execution awaits testing in a Docker-enabled environment.*

## 26. CI/CD Pipeline

`.github/workflows/ci.yml` runs on pushes/PRs to `main` and `master`:
1. Installs root (`npm ci`) and backend (`npm --prefix server ci`) dependencies.
2. Runs TypeScript type checking (`npx tsc -b --noEmit`).
3. Runs ESLint (`npm run lint`).
4. Executes full Node test suite (`npm run test:api`).
5. Builds frontend production bundle (`npm run build`).
6. Runs `npm audit --omit=dev`.
7. Validates Docker image builds for `Dockerfile.backend` and `Dockerfile.frontend` (`push: false`).

## 27. Testing Strategy & Running Tests

The repository uses Node.js's built-in test runner (`node --test server/*.test.js`, **53 tests**) for backend API/security/heuristic/E2E verification, plus **Vitest + React Testing Library** (`npm run test:ui`, **7 tests**) for frontend components and data-honesty assertions:
- `server/api.test.js` (28 tests): Health, feature flags, ride filters, demo auth, scenarios, optimization, trip shares, bookings, notifications, payments, verification, smart pickups, multi-modal compare, NL AI parser, chat, personal analytics, settings, split fares, cancellation refunds, SOS, email tokens, wallet ledger, carbon, and `REG-01`–`REG-05` regressions.
- `server/routePlanner.test.js` (7 tests): Feasibility, capacity, time windows, matrix validation, coordinate synthesis, fairness.
- `server/security.test.js` (11 tests): Malformed JWT, RBAC 403/200 enforcement, Razorpay HMAC verify/reject, receipt HMAC integrity, idempotency replay guard, single-use email token invalidation, 120s cooldown rate limit, negative input validation.
- `server/e2e.test.js` (7 tests): Passenger discovery-to-chat flow, multi-stop optimization precedence, SOS trigger-to-admin-resolution flow, split fare + cancellation math, wallet ledger top-up + HMAC receipt retrieval, saved routes/favourite hubs/recurring rides/booking timeline stages, admin overview RBAC + password policy validation.
- `src/components/__tests__/commutex.ui.test.tsx` (7 tests): `BookingTimeline`, `EmptyState`, `Footer` (no fake tonnage), `InteractiveMap` schematic disclaimer, `LandingPage` capabilities strip, `DiscoveryPage` qualitative match badge & `"New driver"` honesty, `AnalyticsPage` zero-trip empty state.

```bash
# Run all 53 backend, security, heuristic & E2E tests
npm run test:api

# Run all 7 Vitest + React Testing Library UI component tests
npm run test:ui

# Export machine-readable JUnit XML test report (docs/junit-results.xml)
npm run test:junit

# Run TypeScript check
npx tsc -b --noEmit

# Run ESLint static checks
npm run lint

# Run TypeScript check + Vite production build
npm run build
```

## 28. Installation & Local Development Setup

### Prerequisites
- **Node.js 20+** and **npm 10+**
- Optional: **MongoDB 7+** (for persistent mode) and **Docker Compose**

### Setup & Run (Zero-Config Simulation Mode)

```bash
# 1. Install frontend and backend dependencies
npm install
npm --prefix server install

# 2. Optional: configure environment variables
cp .env.example .env

# 3. Start the Express API server (http://127.0.0.1:5000)
npm run dev:api

# 4. In a second terminal, start the Vite dev server (http://localhost:5173)
npm run dev
```

*Vite proxies `/api/*` requests to `http://127.0.0.1:5000` automatically during local development (`vite.config.ts`).*

## 29. Environment Variables

Defined in [`.env.example`](.env.example):

| Variable | Required? | Default / Example | Description |
| :--- | :---: | :--- | :--- |
| `HOST` | No | `127.0.0.1` (`0.0.0.0` in prod) | Network interface for Express API |
| `PORT` | No | `5000` (`0` in tests) | Backend HTTP port |
| `NODE_ENV` | No | `development` | `development` \| `production` \| `test` |
| `CLIENT_URL` | No | `http://localhost:5173` | Comma-separated CORS origin allowlist |
| `MONGODB_URI` | For Connected Mode | `mongodb://127.0.0.1:27017/commutex` | Omit to run in Simulation Mode |
| `JWT_SECRET` | When `MONGODB_URI` set | — | Server crashes on startup in Connected Mode if omitted |
| `FEATURE_COMMUTE_CIRCLES` | No | `true` | Set `'false'` to disable Commute Circles flag |
| `RAZORPAY_KEY_ID` | Optional | Empty | Razorpay API key ID |
| `RAZORPAY_KEY_SECRET` | Optional | Empty | Razorpay secret for HMAC validation |
| `RAZORPAY_WEBHOOK_SECRET` | Optional | Empty | Razorpay webhook signing secret |
| `TWILIO_ACCOUNT_SID` | Optional | Empty | Twilio SID for real SMS SOS dispatch |
| `TWILIO_AUTH_TOKEN` | Optional | Empty | Twilio auth token |
| `TWILIO_PHONE_NUMBER` | Optional | Empty | Sender phone number |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Optional | Empty / `587` | SMTP relay for verification emails |
| `VITE_API_URL` | Build-time (Docker) | `/api` | API base URL used by `src/services/api.ts` |

## 30. Database & External Service Configuration

- **MongoDB:** Supply `MONGODB_URI` and `JWT_SECRET` in `.env`. On boot, `server/index.js` connects via Mongoose and initializes indexes on all 19 models.
- **External Providers:** Razorpay, Twilio, and SMTP variables are currently optional configuration hooks; when unset, payment signatures/ledgers, SOS alerts, and verification tokens run safely in transparent simulation mode without faking external delivery.

## 31. API Documentation

- **OpenAPI 3.0.3 Spec:** [`server/openapi.json`](server/openapi.json) served live at `GET /api/docs/openapi.json`.
- Key endpoint groups: `/api/health/*`, `/api/config/features`, `/api/auth/*`, `/api/rides/*`, `/api/routes/*`, `/api/bookings/*`, `/api/circles/*`, `/api/trusted-contacts/*`, `/api/trip-shares/*`, `/api/verification/*`, `/api/notifications/*`, `/api/payments/*`, `/api/fares/*`, `/api/safety/sos/*`, `/api/wallet/*`, `/api/carbon/*`, `/api/disputes`, `/api/reviews`, `/api/messages/*`, `/api/journeys/compare`, `/api/ai/parse-query`, `/api/analytics/*`, `/api/users/settings`, `/api/admin/*`.

## 32. Production Build

```bash
npm run build
```
Executes `tsc -b` followed by `vite build`, generating `dist/index.html`, `dist/assets/*.css`, and `dist/assets/*.js`. Start the production API with:
```bash
npm run start:api
```

## 33. Troubleshooting

- **`JWT_SECRET is required when MONGODB_URI is configured`:** Add a strong random `JWT_SECRET` to `.env` whenever `MONGODB_URI` is set.
- **Backend dependency errors (`Cannot find package 'express'`):** Ensure you ran `npm --prefix server install` in addition to root `npm install`.
- **Port 5000 already in use:** Change `PORT` in `.env` (and update `vite.config.ts` proxy if needed), or stop background Node processes.
- **Windows PowerShell `&&` error:** Use PowerShell `;` or run inside `cmd.exe /c "..."`.

## 34. Security and Privacy

- `helmet()` security headers, `x-powered-by` disabled, origin-allowlisted CORS, `100kb` JSON payload cap, 300 req / 15 min IP rate limiting.
- `bcryptjs` (cost 12) password hashing, excluded from queries via `select: false`.
- Strict RBAC (`requireRole('admin', 'moderator')`), booking participant checks on `/api/messages/:bookingId`, SHA-256 hashing of verification & trip-share tokens, constant-time HMAC comparison (`crypto.timingSafeEqual`).
- Full security audit and npm advisory breakdown: [`docs/SECURITY_AUDIT.md`](docs/SECURITY_AUDIT.md).

## 35. Current Limitations & Future Enhancements

### Current Limitations
1. External third-party credentials (`RAZORPAY_*`, `TWILIO_*`, `SMTP_*`, external road directions API) operate via documented configuration boundaries and safe simulation fallbacks until keys are supplied in `.env`.
2. In-app chat polls via REST every 6 seconds rather than using Socket.IO WebSockets; Web Push (`flags.pushNotifications`) is intentionally disabled.
3. Local audit workstation does not have `mongod` or Docker Engine running, so live multi-replica MongoDB concurrency and Docker Compose runtime were not executed locally (full schema/service wiring and container definitions are complete).
4. `server/` `mongoose@8.x` carries an upstream `mongodb` driver advisory (`npm audit`) requiring evaluation of `mongoose@9.13.4` (`--force`); root frontend tooling has **0 vulnerabilities**.

### Future Enhancements & Audit Documentation
- Add live Razorpay/Twilio/SMTP/OSRM keys in production `.env`, Socket.IO real-time events, and Playwright browser E2E CI workflow.
- Full audit & QA documentation in [`docs/`](docs/):
  - [`docs/UI_UX_AUDIT.md`](docs/UI_UX_AUDIT.md)
  - [`docs/FEATURE_STATUS.md`](docs/FEATURE_STATUS.md)
  - [`docs/DATA_CLEANUP_REPORT.md`](docs/DATA_CLEANUP_REPORT.md)
  - [`docs/SECURITY_AUDIT.md`](docs/SECURITY_AUDIT.md)
  - [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md)
  - [`docs/KNOWN_LIMITATIONS.md`](docs/KNOWN_LIMITATIONS.md)
  - [`docs/QA_COMPLETION_REPORT.md`](docs/QA_COMPLETION_REPORT.md)
  - [`docs/PERFORMANCE_REPORT.md`](docs/PERFORMANCE_REPORT.md)
  - [`docs/RELEASE_READINESS.md`](docs/RELEASE_READINESS.md)

## 36. Contribution & License

### Contribution Guidelines
1. Create a feature branch from `main`.
2. Keep changes scoped and preserve dual-mode (`simulation` + `connected`) compatibility.
3. Run `npm run lint`, `npm run test:api`, and `npm run build` cleanly before opening a PR.

### License
No license file (`LICENSE`) is currently defined in this repository (`"private": true` in `package.json`). All rights reserved unless a license is explicitly added.
