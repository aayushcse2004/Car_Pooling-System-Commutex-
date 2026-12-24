# CommuteX — Comprehensive Repository & Technical Audit

**Document ID:** AUD-2026-002  
**Audit Date:** December 14, 2026  
**Auditor Role:** Principal Software Engineer & Product Auditor  
**Scope:** Full-Stack Repository (`src/`, `server/`, `public/`, `docker-compose.yml`, `.github/workflows/ci.yml`, `.env.example`, `README.md`)  

---

## 1. Repository Architecture Overview

CommuteX is a full-stack corridor carpooling and mobility platform targeting metropolitan tech corridors (seeded for Hyderabad: Kondapur, HITEC City, Gachibowli, Financial District, Miyapur, Botanical Garden, Cyber Towers, Madhapur, WaveRock, JNTU).

- **Frontend:** React `^19.3.1`, TypeScript `~6.0.3`, Vite `^7.1.6` (`vite v7.3.8`), Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React `^0.525.0`.
- **Backend:** Node.js ES Modules, Express `^4.21.2`, Mongoose `^8.24.1`, `jsonwebtoken`, `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `dotenv`.
- **Dual Execution Modes:**
  - **Simulation Mode (Default when `MONGODB_URI` is unset):** Runs all REST endpoints against curated in-memory state (`server/index.js` + `server/services/*`) with deterministic algorithms and zero external database dependencies.
  - **Connected Mode (When `MONGODB_URI` is provided):** Persists users, driver profiles, rides, bookings, payments, notifications, waitlists, commute circles, trusted contacts, trip shares, disputes, reviews, audit logs, analytics events, chat messages, user settings, wallet ledgers, emergency alerts, and email verification tokens in MongoDB across 19 Mongoose schemas (`server/models.js`).

---

## 2. Feature Classification Matrix

| Category | Features Identified | Notes |
| :--- | :--- | :--- |
| **Fully Implemented (Working E2E)** | Constrained $O(n^4)$ route optimization (`server/routePlanner.js`), deterministic AI ride matching (`matchingEngine.js`), natural-language query parser (`/api/ai/parse-query`), split fare & cancellation refund engine (`fareService.js`), carbon footprint calculator (`carbonService.js`), dark mode (`src/index.css` + `src/App.tsx`), Commute Circles CRUD & membership (`/api/circles`), Admin Oversight UI, OpenAPI 3.0.3 spec (`/api/docs/openapi.json`), PWA manifest & service worker shell (`public/manifest.json`, `public/sw.js`). | All core business algorithms are deterministic and verified by automated tests. |
| **Implemented with Simulation / Fallback Mode** | Multi-passenger booking & seat confirmation/rejection, peer in-trip chat (REST polling), commuter double-entry wallet ledger, driver verification queue, trusted contacts, expiring trip-sharing links, personal & admin analytics, in-app notifications. | Work via API in simulation mode AND have Mongoose schemas for connected MongoDB mode. Note: `walletService.js`, `emailService.js`, and SOS incident queries in `emergencyService.js` currently use in-memory Maps/arrays unless expanded with direct Mongoose read/write paths in connected mode. |
| **Partially Implemented (Requires External Credentials / Infra)** | **Live Razorpay Checkout & Webhooks** (HMAC verification implemented, live API order creation unconfigured without `RAZORPAY_KEY_ID`/`RAZORPAY_KEY_SECRET`), **SOS Carrier SMS Dispatch** (incident creation, escalation, admin resolution work; SMS gateway requires `TWILIO_*`), **SMTP Email Delivery** (256-bit SHA-256 token lifecycle works; email transport requires `SMTP_*`), **Browser Push Notifications** (`flags.pushNotifications = false`), **Live GPS Telemetry** (`flags.liveLocation = false`, disclosed transparently in Trip Share viewer). | Properly gated behind environment variables and surfaced transparently in UI notices. |
| **Unavailable / Not Implemented** | Real-time Socket.IO WebSocket server (in-app chat uses HTTP polling every 6s), browser E2E Playwright suite (not installed in repo), live MongoDB runtime container & Docker engine on current Windows audit host. | Documented accurately under Current Limitations and Roadmap. |

---

## 3. Critical Issues Identified & Remediated During Audit

1. **Missing Tailwind CSS Compiler (`package.json`, `vite.config.ts`, `src/index.css`) — CRITICAL UI DEFECT (FIXED):**
   - *Finding:* All 11 pages and 10 components relied heavily on Tailwind v4 utility classes (`dark:*`, `lg:grid-cols-6`, `bg-emerald-950/70`, `bg-gradient-to-r`, `animate-in`), yet `tailwindcss` was absent from `package.json`; `src/App.css` contained only partial hand-written CSS shims.
   - *Fix:* Installed `tailwindcss` and `@tailwindcss/vite`, configured `tailwindcss()` in `vite.config.ts`, configured `@import "tailwindcss";` and `@custom-variant dark (&:where(.dark, .dark *));` in `src/index.css`, and replaced `src/App.css` with clean animation/reduced-motion rules.
2. **Route Optimization UI-to-Backend Schema Mismatch (`src/pages/RoutePlannerPage.tsx` vs `server/routePlanner.js`) — HIGH DEFECT (FIXED):**
   - *Finding:* Clicking "Optimize Route" sent `{ driver: { origin, destination, ... }, passengers: [{ pickup, dropoff, ... }] }`, whereas `optimizeRoute()` expected `{ locations, distanceMatrix, durationMatrix, vehicleCapacity, ... }` and returned HTTP 400 `TypeError`.
   - *Fix:* Added `normalizeRouteInput()` in `server/routePlanner.js` supporting both canonical matrices/locations and UI `{ driver, passengers }` payloads with automatic coordinate lookup and stop-name mapping (`REG-01`).
3. **Ride Discovery & Seat Count Contract Mismatches (`server/index.js`, `DiscoveryPage.tsx`, `RideDetailsModal.tsx`, `DriverDashboard.tsx`) — HIGH DEFECT (FIXED):**
   - *Finding:* Frontend sent `minSeats`, `vehicleType`, `allowSmoking`, `luggageAllowed`, `driverVerified` while backend ignored `minSeats` (read `seats`), ignored `vehicleType` (read `vehicle`), ignored `allowSmoking`/`luggageAllowed`/`driverVerified`, hardcoded `allowSmoking: false` on ride creation, and returned `seatsAvailable` while modals read `ride.seats` (locking seat selector `+` to 1 seat).
   - *Fix:* Harmonized query parameters, normalized `publicRide()` and `formatBooking()`, updated `DiscoveryPage.tsx` to display dynamic `ride.matchScore`, and added `'EV Sedan'` to `Ride.vehicleType` enum in `server/models.js`.
4. **Booking Rejection & Double-Cancellation Seat Inflation (`server/index.js`) — HIGH DEFECT (FIXED):**
   - *Finding:* `PATCH /api/bookings/:id/confirm` ignored `{ status: 'rejected' }` and always confirmed; `PATCH /api/bookings/:id/cancel` in simulation mode incremented `seatsAvailable` on repeated calls to the same booking; `POST /api/bookings` lacked duplicate-booking prevention in simulation mode.
   - *Fix:* Added rejection handling, duplicate active booking prevention (`409`), idempotency key lookup, and status guard on cancellation (`REG-02`).
5. **Chat Wildcard IDOR Vulnerability (`server/index.js`) — HIGH SECURITY DEFECT (FIXED):**
   - *Finding:* `GET /api/messages/:bookingId` matched `bookingId.startsWith('demo-')`, returning all demo messages across bookings; connected mode failed to verify booking participation.
   - *Fix:* Enforced exact `bookingId` filtering in simulation mode (`REG-04`) and strict participant/admin authorization checks in connected mode.
6. **Trusted Contact Consent, Circle Persistence, Admin SOS Desk & Email Verification UI (`SafetyCenterPage.tsx`, `CommuteCirclesPage.tsx`, `AdminDashboard.tsx`, `SettingsPage.tsx`, `Footer.tsx`, `App.tsx`) — HIGH UX/INTEGRATION DEFECTS (FIXED):**
   - *Finding:* `SafetyCenterPage` omitted `consentConfirmed: true` (causing 400 on every add) and sent human strings incompatible with Mongoose `Dispute.category` enum; `CommuteCirclesPage` toggled membership locally only; `AdminDashboard` couldn't view/resolve SOS incidents and mismatched `verified`/`notes` payloads; `Footer` policy links were dead `<span>` elements; `SettingsPage` lacked Email Verification triggers; `App.tsx` didn't render `?share=` links.
   - *Fix:* Wired every control end-to-end with verified backend handlers and added `REG-03` & `REG-05`.
7. **Docker Container Networking & Windows OpenAPI Path Bug (`server/index.js`, `Dockerfile.frontend`, `docker-compose.yml`) — HIGH OPS DEFECT (FIXED):**
   - *Finding:* `server/index.js` hardcoded `127.0.0.1` binding (blocking Docker container traffic), failed to `.init()` 5 new Mongoose models, and used `URL.pathname` (breaking `res.sendFile` on Windows); `Dockerfile.frontend` ignored build-time `VITE_API_URL`; `docker-compose.yml` hardcoded a static `JWT_SECRET`.
   - *Fix:* Bound `'0.0.0.0'` in production (`HOST` configurable), used `fileURLToPath`, initialized all 19 Mongoose models, wired build-time `VITE_API_URL` in `Dockerfile.frontend`, and parameterized `${JWT_SECRET}` in `docker-compose.yml`.

---

## 4. Remaining Architectural Gaps (Transparent Disclosure)

1. **Connected MongoDB Persistence in Auxiliary Services:** `walletService.js`, `emailService.js`, and `emergencyService.js` currently manage transactions, email tokens, and SOS incident lists in in-memory Maps/arrays while `models.js` defines `WalletLedger`, `EmailVerificationToken`, and `EmergencyAlert` schemas. Full multi-instance horizontal scaling in connected mode will require wiring those three service modules directly to Mongoose queries (`WalletLedger.findOneAndUpdate`, etc.).
2. **Real-Time Socket Transport:** Chat runs reliably over authenticated REST endpoints with a 6-second client poll interval (`ChatModal.tsx`). True push WebSocket transport (`socket.io`) is not yet installed.
3. **Browser E2E & Container Execution:** Playwright and Docker Engine are not installed in this Windows test environment, so browser UI flows and multi-container Docker Compose runtime remain verified via code audit, Vite build, and HTTP API/E2E suites rather than live headless Chromium/Docker execution.
