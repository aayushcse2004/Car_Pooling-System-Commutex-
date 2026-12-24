# CommuteX — Comprehensive Defect & Bug Resolution Report

**Document ID:** BUG-REP-2026-002  
**Project:** CommuteX Carpooling Platform  
**Audit Cycles:** Cycle 1 (8 defects) + Cycle 2 Full-Stack Audit (11 defects)  
**Total Defects Tracked:** 19  
**Defects Resolved:** 19  
**Defects Open (Application Code):** 0  

---

## 1. Defect Summary Table

| Defect ID | Severity | Component | Summary | Root Cause | Status | Verification |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **BUG-01** | High | Backend / Test Harness | Port 5000 collision (`EADDRINUSE`) during concurrent `node --test` suites | `server/index.js` bound strictly to port 5000 without test environment detection | **RESOLVED** | `npm run test:api` |
| **BUG-02** | Medium | Frontend / React | ESLint unused import & dependency warnings across TSX views | Unused Lucide icons (`X`, `DollarSign`, `Clock`) and `exhaustive-deps` warnings | **RESOLVED** | `npm run lint` |
| **BUG-03** | Low | Database / Mongoose | Duplicate index warning on `UserSettings.user` | Explicit `.index()` invoked alongside `unique: true` | **RESOLVED** | [models.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/models.js) |
| **BUG-04** | High | Financial / Fare Engine | Distance split 1-penny rounding drift on uneven ratios | `Math.floor()` truncation omitted modulo remainder balancing | **RESOLVED** | `E2E-04` |
| **BUG-05** | High | Financial / Cancellation | Driver cancellation penalized passengers with late fee | Missing `cancelledBy === 'driver'` override branch | **RESOLVED** | `E2E-04` |
| **BUG-06** | Critical | Security / Auth | Email verification token replay vulnerability | Single-use `used` flag not checked/flipped on verification | **RESOLVED** | `SEC-TOKEN-01` |
| **BUG-07** | High | Security / RBAC | Missing role guard on verification endpoint | Route lacked `requireRole('admin', 'moderator')` check | **RESOLVED** | `SEC-RBAC-02` |
| **BUG-08** | Low | DevOps / Shell | Windows PowerShell syntax rejection of `&&` chains | PowerShell 5.1 requires `;` or `cmd.exe /c` wrapper | **RESOLVED** | Verified CLI execution |
| **BUG-09** | **Critical** | Frontend / CSS & Dark Mode | Tailwind CSS compiler missing; half of Tailwind utility classes & `dark:` variants unstyled | `tailwindcss` absent from `package.json`; `App.css` contained partial hand-written CSS shims missing grids, gradients, opacity & dark modifiers | **RESOLVED** | Installed `tailwindcss` + `@tailwindcss/vite`, configured `vite.config.ts` & `src/index.css` |
| **BUG-10** | High | Frontend ↔ Backend / Routing | Route Planner "Optimize Route" always returned HTTP 400 | `RoutePlannerPage.tsx` sent `{ driver, passengers }` while `routePlanner.js` required `{ locations, distanceMatrix, ... }` | **RESOLVED** | Added `normalizeRouteInput()` + `REG-01` |
| **BUG-11** | High | Frontend ↔ Backend / Rides | Discovery filters (`minSeats`, `vehicleType`, `allowSmoking`, `luggageAllowed`, `driverVerified`) ignored; seat selector locked at 1 seat | Query parameter names and `seats` vs `seatsAvailable` field names mismatched across `api.ts`, `server/index.js`, and modals | **RESOLVED** | Updated `GET /api/rides`, `POST /api/rides`, `publicRide()`, `RideDetailsModal.tsx`, `DiscoveryPage.tsx` |
| **BUG-12** | High | Backend / Bookings | Driver clicking "Decline" confirmed bookings instead of rejecting; double-cancellation doubled restored seats; simulation mode allowed duplicate bookings | `PATCH /api/bookings/:id/confirm` ignored `req.body.status`; `cancel` in demoMode lacked status guard; `POST /api/bookings` skipped duplicate check | **RESOLVED** | Fixed in `server/index.js` + `REG-02` |
| **BUG-13** | High | Security / Chat IDOR | `GET /api/messages/:bookingId` leaked all demo messages for any `demo-*` ID; connected mode lacked participant verification | Wildcard `bookingId.startsWith('demo-')` check in demoMode and missing booking ownership check in connected mode | **RESOLVED** | Strict booking filter & participant/admin check + `REG-04` |
| **BUG-14** | High | Frontend ↔ Backend / Safety | Adding Trusted Contact from UI always failed HTTP 400; Incident categories failed Mongoose enum validation | `SafetyCenterPage.tsx` omitted `consentConfirmed: true` and submitted display strings not matching `Dispute.category` enum | **RESOLVED** | Added consent checkbox, aligned categories & added backend enum mapping |
| **BUG-15** | Medium | Frontend ↔ Backend / Circles | Joining/leaving circles only updated local React state and `POST /api/circles` field names mismatched | `toggleJoin` lacked backend call; `server/index.js` expected `fromZone/toZone` instead of `from/to` | **RESOLVED** | Added `POST /api/circles/:id/join`, normalized responses + `REG-03` |
| **BUG-16** | Medium | Frontend ↔ Backend / Admin & Driver | Admin KYC approval sent `'verified'` while backend checked `'verify'`; dispute notes/metrics/audit log keys mismatched; Admin UI lacked SOS resolution desk | Schema/payload mismatch across `verificationService.js`, `AdminDashboard.tsx`, `DriverDashboard.tsx` | **RESOLVED** | Normalized fields, wired SOS Admin panel + `REG-05` |
| **BUG-17** | Medium | Frontend / UX & Auth | `AuthModal` registration didn't invoke `/api/auth/register`; `SettingsPage` had no UI to test email verification; `Footer` policy links were non-functional `<span>` elements; `?share=` trip links had no viewer | Unwired registration flow, missing verification controls, dead footer links, missing share route handler | **RESOLVED** | Wired `register()`, added Email Verification card, Policy modal, and `?share=` Trip Share view |
| **BUG-18** | High | DevOps / Docker & Windows | `server/index.js` bound strictly to `127.0.0.1` (breaking Docker port forwarding); OpenAPI `sendFile` failed on Windows; `Dockerfile.frontend` ignored `VITE_API_URL`; 5 Mongoose models uninitialized | Hardcoded `127.0.0.1`, `URL.pathname` on Windows, missing `ARG VITE_API_URL`, missing `.init()` calls | **RESOLVED** | Fixed host binding (`0.0.0.0` in prod), `fileURLToPath`, Docker build args, initialized all 19 models (`REG-05`) |
| **BUG-19** | High | Database / Mongoose Schema | Selecting `'EV Sedan'` in OfferRideModal or `'Dismiss'` in AdminDashboard threw `ValidationError` in MongoDB | Enum arrays in `server/models.js` omitted `'EV Sedan'` and `'dismissed'` | **RESOLVED** | Updated enums and added `paymentStatus` to `Booking` schema (`REG-02`) |

---

## 2. Regression Verification

Every code defect fixed above was retested through the combined automated suite:
- `npm run test:api`: **51/51 passing** (including `REG-01` through `REG-05`, `SEC-AUTH-01` through `SEC-INPUT-01`, `E2E-01` through `E2E-05`).
- `npm run lint`: **0 errors** (2 non-blocking React FastRefresh warnings in `Context` helper exports).
- `npm run build` (`tsc -b && vite build`): **Passed cleanly** with real Tailwind CSS v4 bundle generated (`dist/assets/index-SYRiUmN8.css`, `71.88 kB`).
