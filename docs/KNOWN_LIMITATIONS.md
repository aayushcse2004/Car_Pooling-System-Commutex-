# CommuteX — Known Limitations & Unconfigured Integrations

**Last Updated:** December 22, 2026  

---

## 1. Local Environment & Unconfigured Third-Party Credentials

| Area | Current Behavior | Requirement for Production Activation |
| :--- | :--- | :--- |
| **MongoDB Runtime (`mongod`)** | All Mongoose schemas (`WalletLedger`, `EmailVerificationToken`, `EmergencyAlert`, `User`, `Ride`, `Booking`, `UserSettings`, `AuditLog`) and query logic are implemented. When `MONGODB_URI` is unset (as on the local test host without `mongod`), the server runs cleanly in deterministic **Simulation Mode**. | Configure `MONGODB_URI` and a strong `JWT_SECRET` in `.env` against a running MongoDB 7+ instance or replica set. |
| **Live SMS Dispatch (SOS)** | `emergencyService.js` persists incidents to `EmergencyAlert` + `AuditLog` (when connected) and flags `providerConnected: false`, `status: 'recorded_pending_sms_gateway'` when Twilio keys are unset. | Configure `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` / `TWILIO_PHONE_NUMBER` and wire the HTTP SDK call. |
| **Live SMTP Email Delivery** | `emailService.js` generates SHA-256 single-use verification tokens with 120s rate limiting and stores `EmailVerificationToken` in MongoDB, marking delivery as test mode until SMTP is configured. | Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` with an email transport (e.g. Nodemailer). |
| **Live Payment Gateway (Razorpay)** | `walletService.js` executes double-entry `WalletLedger` persistence (connected mode), constant-time HMAC signature checks, and server-signed receipts. Top-ups and ride checkout currently operate as sandboxed/simulated settlements. | Configure `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` and wire frontend Checkout SDK modal. |
| **Live Road Routing Provider** | `routePlanner.js` calculates routes and `O(n^4)` constrained insertion detours using corridor zone distance matrices and haversine estimates, clearly disclosed in UI and API output. | Integrate Google Maps Routes API, Mapbox Directions API, or self-hosted OSRM with API key caching. |
| **Live Real-Time WebSockets & Push** | In-app chat (`ChatModal`) polls REST every 6s; notifications poll every 15s (`NotificationContext`). Web Push (`flags.pushNotifications`) is intentionally disabled. | Add Socket.IO server/client events and VAPID Web Push keys if sub-second push latency is required. |
| **Document File Storage** | Driver verification submits license & vehicle RC metadata without handling raw image/PDF binary uploads. | Add pre-signed private object storage (S3/GCS) with MIME validation and AV scanning. |
| **Docker Runtime & Playwright E2E** | `Dockerfile.backend`, `Dockerfile.frontend`, `docker-compose.yml`, and `.github/workflows/ci.yml` exist; local verification host lacked Docker Engine and Playwright browser binaries. | Run `docker compose up --build -d` and optionally add Playwright specs in CI. |
| **Upstream `mongoose` Advisory** | `server/package.json` uses `mongoose@8.24.1`; transitive `mongodb` driver triggers upstream `npm audit` advisories. Root frontend dependencies report **0 vulnerabilities**. | Evaluate upgrading `mongoose` to `9.13.4` (`npm audit fix --force`) and test against live MongoDB. |
