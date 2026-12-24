# CommuteX — Application Security & Threat Audit Report

**Document ID:** SEC-AUDIT-2026-002  
**Audit Date:** December 14, 2026  
**Scope:** Authentication, RBAC, IDOR, Cryptography, Rate Limiting, HTTP Hardening, Dependency Advisories  

---

## 1. Security Architecture & Controls Audited

| Domain | Control Implementation | Verification Result | Reference |
| :--- | :--- | :--- | :--- |
| **JWT & Session Security** | `JWT_SECRET` mandatory when `MONGODB_URI` is set (throws startup error otherwise). HS256 JWT with `4h` expiry and `issuer: 'commutex'`. DB mode re-checks `user.disabledAt`. | **PASSED** (`SEC-AUTH-01`) | [auth.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/middleware/auth.js) |
| **Role-Based Access Control (RBAC)** | `requireRole('admin', 'moderator')` enforces 403 rejection for unprivileged passenger/driver accounts across admin verification queues, disputes, audit logs, and SOS incident endpoints. | **PASSED** (`SEC-RBAC-01`, `02`, `03`) | [index.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/index.js) |
| **Password Hashing** | `bcryptjs` with cost factor 12 on `/api/auth/register`; `passwordHash` excluded from queries via schema `select: false`. | **VERIFIED** (Code inspection) | [models.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/models.js) |
| **IDOR & Chat Privacy Protection** | Fixed `GET /api/messages/:bookingId` wildcard `demo-` leak (`BUG-13`); connected mode validates booking participation (`passenger`, `driver`, or `admin`). | **PASSED** (`REG-04`) | [index.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/index.js) |
| **NoSQL Injection Mitigation** | Ride discovery sanitizes regex special characters (`from`/`to`); all Mongoose schemas validate types/enums/bounds; strict JSON body parsing. | **VERIFIED** (Code inspection) | [index.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/index.js) |
| **Payment Signature Verification** | Constant-time HMAC-SHA256 verification via `crypto.timingSafeEqual()` rejects tampered Razorpay payment payloads. | **PASSED** (`SEC-HMAC-01`, `02`) | [walletService.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/services/walletService.js) |
| **Receipt & Trip-Share Crypto** | Receipts signed with SHA-256 HMAC (`SEC-HMAC-03`); trip-share links generate 256-bit `base64url` tokens and persist SHA-256 hashes with MongoDB TTL eviction. | **PASSED** (`SEC-HMAC-03`, `TC-API-08`) | [fareService.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/services/fareService.js) |
| **Replay & Double-Spend Prevention** | Wallet ledger enforces `idempotencyKey` deduplication (`SEC-REPLAY-01`); email tokens enforce single-use `used` invalidation (`SEC-TOKEN-01`) & 120s rate limit (`SEC-RATE-01`). | **PASSED** | [emailService.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/services/emailService.js) |
| **HTTP Hardening** | `helmet()` security headers, `cors()` origin whitelist from `CLIENT_URL`, `express.json({ limit: '100kb' })`, `express-rate-limit` (300 req / 15 min), disabled `x-powered-by`. | **VERIFIED** | [index.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/server/index.js) |
| **PWA Cache Safety** | Service worker `sw.js` enforces network-first on `/api/*` and never caches auth tokens or API JSON bodies for `POST`/private mutations. | **VERIFIED** | [sw.js](file:///c:/Users/aayus/OneDrive/Desktop/codeing/car_pooling_ak/public/sw.js) |

---

## 2. Dependency Vulnerability Audit (`npm audit`)

1. **Root Frontend & Tooling (`package.json`, 259 packages):**
   - `npm audit fix` resolved earlier `cross-spawn` and `minimatch` advisories.
   - **Current Status:** **0 vulnerabilities** (`0 info`, `0 low`, `0 moderate`, `0 high`, `0 critical`).
2. **Backend (`server/package.json`, 109 dependencies):**
   - Ran non-breaking `npm audit fix` updating Mongoose within `^8.24.1`.
   - **Remaining Advisories:** `mongodb` driver transitive dependency (`3.3.3 - 7.9.0-dev` via `mongoose@8.x`) flags **2 critical** / upstream advisories (`GHSA-qmhq-mh7j-xr7c` SRV redirect, `GHSA-77w5-j825-v4qm` timeout reply leak, `GHSA-c5cf-gf4q-92vj` OIDC `ALLOWED_HOSTS`). Resolving requires breaking upgrade to `mongoose@9.13.4` (`npm audit fix --force`) and regression verification against a live MongoDB replica set.

---

## 3. Remaining Security Considerations Before Live Production
1. **No Raw Card / Document Uploads Handled Directly Yet:** Driver verification accepts document metadata (`licenseNumber`, `vehicleRegistration`, optional URL string) rather than binary multipart file uploads (`multer` / S3 presigned URLs), limiting malicious upload attack surface today while awaiting private S3 bucket integration.
2. **Simulation Mode Guardrail:** Ensure `MONGODB_URI` and a high-entropy `JWT_SECRET` (64+ chars) are always injected in production containers so the API never falls back to simulation authentication (`!process.env.MONGODB_URI`).
3. **CSRF Notice:** Current frontend uses `Authorization: Bearer <token>` headers rather than cookies, mitigating ambient CSRF risk; switching to `httpOnly` cookies later would require CSRF token middleware.
