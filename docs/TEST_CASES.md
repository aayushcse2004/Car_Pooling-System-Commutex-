# CommuteX — Test Case Specifications & Execution Results

**Document ID:** TC-SPEC-2026-002  
**Total Automated Tests Executed:** 51  
**Execution Result:** 51 PASSED, 0 FAILED, 0 SKIPPED  
**Test Runner:** Node.js built-in test runner (`node --test server/*.test.js`)  
**Execution Duration:** ~2.41 seconds  

---

## 1. REST API, Core Feature & Regression Tests (`server/api.test.js`) — 28 Tests

| Test ID | Feature / Regression Scope | Expected Output | Verified Status | Source Reference |
| :--- | :--- | :--- | :--- | :--- |
| **TC-API-01** | Liveness Probe (`GET /api/health/live`) | HTTP 200 `{ success: true, status: 'live' }` | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L28) |
| **TC-API-02** | Readiness Probe (`GET /api/health/ready`) | HTTP 200 `{ success: true, mode: 'simulation' }` | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L36) |
| **TC-API-03** | Feature Flags (`GET /api/config/features`) | HTTP 200 returning active toggle object | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L44) |
| **TC-API-04** | Ride Discovery Filtering (`GET /api/rides?from=Kondapur`) | HTTP 200 filtered rides with match scores | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L52) |
| **TC-API-05** | Demo Login (`POST /api/auth/login`) | HTTP 200 signed JWT & driver role profile | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L62) |
| **TC-API-06** | Route Scenarios (`GET /api/routes/scenarios`) | HTTP 200 $\ge 3$ presets + known corridor zones | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L76) |
| **TC-API-07** | HTTP Route Optimization (`POST /api/routes/optimize`) | HTTP 200 `{ feasible: true, route: [...] }` | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L87) |
| **TC-API-08** | Trip Share Lifecycle (`POST` + `GET /api/trip-shares`) | HTTP 201 token with TTL, HTTP 200 masked trip view | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L106) |
| **TC-API-09** | Booking Creation & Listing (`POST /api/bookings`, `GET /mine`) | HTTP 201 confirmed booking on `demo-ride-3`, reflected in `/mine` | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L138) |
| **TC-API-10** | In-App Notifications (`GET /api/notifications`) | HTTP 200 notifications array | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L161) |
| **TC-API-11** | Payment Initiation & History (`POST /initiate`, `GET /history`) | HTTP 201 completed mock payment + HMAC signature | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L170) |
| **TC-API-12** | Driver KYC Submission & Admin Oversight | HTTP 201 KYC submission, HTTP 200 metrics & queue | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L194) |
| **TC-API-13** | Smart Pickup Hubs (`GET /api/routes/pickup-recommendations`) | HTTP 200 verified physical corridor hubs | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L230) |
| **TC-API-14** | Multi-Modal Comparison (`POST /api/journeys/compare`) | HTTP 200 comparison across Carpool, Metro, Bus, Solo Cab | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L240) |
| **TC-API-15** | Natural Language Query Parser (`POST /api/ai/parse-query`) | HTTP 200 extracting `from`, `to`, `hasAC` | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L255) |
| **TC-API-16** | Peer In-Trip Chat (`GET /messages/:id`, `POST /messages`) | HTTP 200 history retrieval, HTTP 201 sent message | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L270) |
| **TC-API-17** | Personal Analytics & Settings (`GET /analytics/personal`, `/users/settings`) | HTTP 200 personal metrics & updated preferences | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L292) |
| **TC-API-18** | User Settings Patch (`PATCH /api/users/settings`) | HTTP 200 updated privacy preferences | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L314) |
| **TC-API-19** | Equal Split Fare (`POST /api/fares/calculate-split`) | Exact equal allocation with integer remainder invariant | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L328) |
| **TC-API-20** | Distance Split Fare (`POST /api/fares/calculate-split`) | Exact proportional split summing to total | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L342) |
| **TC-API-21** | Cancellation Refund Estimate (`POST /api/fares/cancellation-estimate`) | HTTP 200 tiered refund percentages | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L354) |
| **TC-API-22** | SOS Emergency Trigger (`POST /api/safety/sos/trigger`) | HTTP 201 incident record with provider notice | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L366) |
| **TC-API-23** | Email Verification Token Replay Check (`POST /api/auth/verify-email`) | First verification succeeds; duplicate rejected with 400 | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L376) |
| **REG-01** | Route Optimizer UI Payload Normalization | Accepts UI `{ driver, passengers }`, returns stop names | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L432) |
| **REG-02** | Booking Guards & EV Sedan Ride Creation | Prevents duplicate bookings (409), blocks double-cancel seat inflation (409), supports `rejected` confirmation | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L454) |
| **REG-03** | Commute Circle Persistence & Membership Toggle | Persists new circle and toggles `joined` via `/api/circles/:id/join` | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L533) |
| **REG-04** | Strict Chat Booking ID Isolation | Non-existent `demo-*` booking returns 0 messages (no wildcard leak) | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L560) |
| **REG-05** | Admin Verification Decision & OpenAPI Delivery | Accepts `decision: 'verified'` and serves OpenAPI `3.0.3` JSON | **PASSED** | [api.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/api.test.js#L567) |

---

## 2. Route Optimization Heuristic Tests (`server/routePlanner.test.js`) — 7 Tests

| Test ID | Constraint / Scenario | Verified Status | Source Reference |
| :--- | :--- | :--- | :--- |
| **TC-ROUTE-01** | Feasible route generation & passenger deviation reporting | **PASSED** | [routePlanner.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/routePlanner.test.js#L30) |
| **TC-ROUTE-02** | Rejection when passenger `maxAdditionalMinutes` exceeded | **PASSED** | [routePlanner.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/routePlanner.test.js#L41) |
| **TC-ROUTE-03** | Rejection when vehicle capacity limit exceeded | **PASSED** | [routePlanner.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/routePlanner.test.js#L56) |
| **TC-ROUTE-04** | Preservation of confirmed passengers & arrival time windows | **PASSED** | [routePlanner.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/routePlanner.test.js#L73) |
| **TC-ROUTE-05** | Input validation throws `TypeError` on malformed matrices | **PASSED** | [routePlanner.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/routePlanner.test.js#L89) |
| **TC-ROUTE-06** | Auto-generation of haversine distance/duration matrices from coordinates | **PASSED** | [routePlanner.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/routePlanner.test.js#L110) |
| **TC-ROUTE-07** | Fairness indicator spread calculation & cost-per-occupant split | **PASSED** | [routePlanner.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/routePlanner.test.js#L125) |

---

## 3. Security, RBAC & Cryptographic Tests (`server/security.test.js`) — 11 Tests

| Test ID | Security Control Verified | Verified Status | Source Reference |
| :--- | :--- | :--- | :--- |
| **SEC-AUTH-01** | Malformed JWT token safely handled without server exception | **PASSED** | [security.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/security.test.js#L35) |
| **SEC-RBAC-01** | Passenger token denied access to Admin SOS incidents (HTTP 403) | **PASSED** | [security.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/security.test.js#L44) |
| **SEC-RBAC-02** | Passenger token denied access to Admin verification queue (HTTP 403) | **PASSED** | [security.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/security.test.js#L54) |
| **SEC-RBAC-03** | Admin token authorized to read SOS incident feed (HTTP 200) | **PASSED** | [security.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/security.test.js#L64) |
| **SEC-HMAC-01** | Authentic Razorpay order/payment HMAC-SHA256 signature accepted | **PASSED** | [security.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/security.test.js#L74) |
| **SEC-HMAC-02** | Tampered Razorpay signature rejected via constant-time compare | **PASSED** | [security.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/security.test.js#L94) |
| **SEC-HMAC-03** | Fare receipt verification HMAC invalidates if amount altered | **PASSED** | [security.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/security.test.js#L112) |
| **SEC-REPLAY-01** | Double-entry wallet rejects duplicate credit for replayed idempotency key | **PASSED** | [security.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/security.test.js#L137) |
| **SEC-TOKEN-01** | Email verification token invalidated immediately after first use | **PASSED** | [security.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/security.test.js#L168) |
| **SEC-RATE-01** | Rapid token regeneration throttled by 120s rate-limit cooldown | **PASSED** | [security.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/security.test.js#L189) |
| **SEC-INPUT-01** | Negative amount wallet credit rejected with HTTP 400 | **PASSED** | [security.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/security.test.js#L204) |

---

## 4. End-to-End API Workflow Tests (`server/e2e.test.js`) — 5 Tests

| Test ID | Workflow Covered | Verified Status | Source Reference |
| :--- | :--- | :--- | :--- |
| **E2E-01** | Passenger search $\to$ AI match score $\to$ Booking $\to$ Chat send/read | **PASSED** | [e2e.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/e2e.test.js#L42) |
| **E2E-02** | Multi-passenger route optimization precedence ($p_i < d_i$) & capacity | **PASSED** | [e2e.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/e2e.test.js#L102) |
| **E2E-03** | Active-trip SOS trigger $\to$ Admin incident triage $\to$ Resolution | **PASSED** | [e2e.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/e2e.test.js#L148) |
| **E2E-04** | Equal split + distance split zero-residual invariant + cancellation refunds | **PASSED** | [e2e.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/e2e.test.js#L196) |
| **E2E-05** | Commuter wallet balance query + ₹750 double-entry credit transaction | **PASSED** | [e2e.test.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/e2e.test.js#L241) |

---

## 5. Missing / Non-Executed Test Coverage (Disclosure)
- **Browser UI E2E (Playwright) & Frontend Unit Tests (Vitest/RTL):** Neither Playwright nor Vitest is configured in `package.json`; UI components and interactivity were verified via TypeScript `tsc -b`, ESLint (`eslint .`), Tailwind CSS + Vite build (`vite build`), static source inspection, and backend HTTP integration coverage.
- **Live Connected MongoDB Concurrency Tests:** Atomic Mongoose booking/seat operations (`findOneAndUpdate` with `$gte` and `$inc`) were verified via schema/controller inspection (`server/index.js`, `server/models.js`), while automated `npm run test:api` executes in zero-dependency simulation mode (`!process.env.MONGODB_URI`).
