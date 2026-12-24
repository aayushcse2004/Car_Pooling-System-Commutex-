# CommuteX 2.0 — Implementation Roadmap

This roadmap outlines the systematic execution plan to elevate CommuteX into an enterprise-grade carpooling and mobility platform.

```mermaid
flowchart LR
    P0["Phase 0<br/>Audit & Architecture"] --> P1["Phase 1<br/>Core Services & Models"]
    P1 --> P2["Phase 2<br/>APIs & Endpoints"]
    P2 --> P3["Phase 3<br/>PWA & Offline"]
    P3 --> P4["Phase 4<br/>Docker & CI/CD"]
    P4 --> P5["Phase 5<br/>Test & Verification"]
    P5 --> P6["Phase 6<br/>Documentation & Delivery"]
```

---

## Phase 0: Project Audit & Architectural Blueprints (Current)
- [x] Comprehensive repository audit (`PROJECT_AUDIT.md`).
- [x] Technical architecture specification (`ARCHITECTURE.md`).
- [x] Security, threat modeling, and privacy plan (`SECURITY_PLAN.md`).
- [x] Detailed implementation roadmap (`IMPLEMENTATION_ROADMAP.md`).

---

## Phase 1: Specialized Backend Domain Services
- [ ] **Split Fare Calculation Service (`server/services/fareService.js`)**:
  - Implement equal split and distance-proportional split policies.
  - Enforce integer arithmetic and exact invariant: $\sum \text{allocated shares} = \text{total fare}$.
  - Cancellation refund calculation matrix (100% full refund > 60 min, partial refund < 60 min).
- [ ] **SOS Emergency & Incident Service (`server/services/emergencyService.js`)**:
  - State machine for active trip SOS alerts (`triggered`, `notified_contacts`, `acknowledged`, `resolved`).
  - Emergency contact notification dispatcher with delivery status tracking.
  - Incident record persistence with immutable audit logs.
- [ ] **Email Verification Service (`server/services/emailService.js`)**:
  - Cryptographically secure 32-byte hex token generation with SHA-256 storage.
  - 24-hour expiration and single-use invalidation.
  - Rate-limited token resend protection (minimum 120s between requests).
- [ ] **Wallet Ledger Service (`server/services/walletService.js`)**:
  - Double-entry wallet ledger (credits, debits, pending escrow).
  - Razorpay HMAC-SHA256 signature verification.
  - Idempotent payment processing.
- [ ] **Carbon Accounting Service (`server/services/carbonService.js`)**:
  - Transparent emissions model: $0.18\text{ kg } CO_2/\text{km}$, $0.08\text{ L petrol}/\text{km}$.
  - Tree-year absorption equivalents ($21\text{ kg } CO_2/\text{tree-year}$).
  - Double-counting prevention.
- [ ] **Database Schema Expansions (`server/models.js`)**:
  - Add `WalletLedger`, `EmergencyAlert`, and `EmailVerificationToken` schemas.

---

## Phase 2: REST API Endpoints & Controller Wiring
- [ ] Connect all domain services into `server/index.js`:
  - `POST /api/fares/calculate-split`: Preview fare distribution for multi-passenger routes.
  - `POST /api/safety/sos/trigger`: Immediate active trip emergency escalation.
  - `GET /api/safety/sos/incidents`: Admin oversight of emergency alerts.
  - `POST /api/auth/verify-email`: Token verification.
  - `POST /api/auth/resend-verification`: Rate-limited resend.
  - `GET /api/wallet/balance`: User wallet balance and transaction ledger.
  - `POST /api/wallet/add-funds`: Idempotent wallet top-up.
  - `GET /api/carbon/summary`: Regional and personal sustainability accounting.

---

## Phase 3: Progressive Web App (PWA) Implementation
- [ ] Web App Manifest (`public/manifest.json`) with app branding, standalone display, and icons.
- [ ] Service Worker (`public/sw.js`) implementing:
  - Cache-first strategy for static assets (CSS, JS, fonts).
  - Network-first strategy for API routes with offline fallback response.
  - Explicit exclusion of authorization headers, tokens, and private documents.
- [ ] Register service worker in `index.html`.

---

## Phase 4: Production Docker & CI/CD Pipelines
- [ ] Multi-stage `Dockerfile.frontend` building static bundle and serving with lightweight alpine webserver.
- [ ] Multi-stage `Dockerfile.backend` running under non-root `node` user with healthcheck.
- [ ] Production-ready `docker-compose.yml` linking frontend, backend, and MongoDB services.
- [ ] GitHub Actions CI workflow (`.github/workflows/ci.yml`) covering:
  - Linting (`npm run lint`).
  - Unit & Integration Testing (`npm run test:api`).
  - Frontend Production Build (`npm run build`).
  - Docker Container Build Validation.

---

## Phase 5: Test Suite Expansion & Full Verification
- [ ] Add unit tests in `server/api.test.js` covering:
  - Fare split rounding invariants.
  - Emergency SOS alert lifecycles.
  - Wallet balance debit/credit and idempotency.
  - Email token hashing and one-time consumption.
- [ ] Run full test suite, linter, and build: `npm run test:api && npm run lint && npm run build`.

---

## Phase 6: Documentation & Final Delivery
- [ ] Overhaul `README.md` with complete documentation, architecture diagrams, API specs, and run instructions.
- [ ] Prepare comprehensive Final Delivery Report.
