# CommuteX — Data Cleanup & Honesty Verification Report

**Audit Date:** December 22, 2026  

---

## 1. Removed Random Numbers, Hardcoded Metrics & Misleading Artifacts

| Item Removed / Replaced | Location | Replacement / Fix |
| :--- | :--- | :--- |
| `Math.random().toString(36)` ID generation | [`server/services/notificationService.js`](../server/services/notificationService.js) | `crypto.randomUUID()` |
| `Math.random().toString(36)` top-up key | [`src/pages/WalletPage.tsx`](../src/pages/WalletPage.tsx) | `crypto.randomUUID()` (with timestamp fallback) |
| Hardcoded `{ totalTripsCompleted: 14280, totalCo2AvoidedTons: 46.2, ... }` | [`server/services/carbonService.js`](../server/services/carbonService.js) | Dynamic aggregation across actual `rides` & `bookings` (`getRegionalSustainabilitySummary(rides, bookings)`) with `estimated: true` methodology note |
| Hardcoded demo `/api/admin/metrics` (`totalUsers: 1420`, `verifiedDrivers: 38`, `completedBookings: 890`, `co2SavedKg: 14200`) | [`server/index.js`](../server/index.js) | Dynamic computation over `demoRides`, `demoBookings`, `verificationService` queue, and `carbonService` (plus live MongoDB `Payment.aggregate` + counts) |
| Hardcoded `/api/analytics/personal` (`totalTrips: 8`, `distanceKm: 184`, `moneySavedINR: 4120`) | [`server/index.js`](../server/index.js) | Computed from authenticated user's actual confirmed/completed bookings and documented ₹14/km + 0.18 kg CO₂/km assumptions |
| Hardcoded Hero metrics (`100% ID Verified Drivers`, `₹6,800+ Avg Monthly Savings`, `14.2 tons CO2 Avoided`) | [`src/pages/LandingPage.tsx`](../src/pages/LandingPage.tsx) | Honest platform engineering capabilities strip |
| Hardcoded Footer stat (`Over 14,200 kg CO2 emissions offset to date`) | [`src/components/Footer.tsx`](../src/components/Footer.tsx) | Neutral methodology statement (`Estimated CO2 savings calculated from recorded trips`) |
| Arbitrary `% Corridor Match` UI badge (`95% Corridor Match`) | [`src/pages/DiscoveryPage.tsx`](../src/pages/DiscoveryPage.tsx), [`server/services/matchingEngine.js`](../server/services/matchingEngine.js) | Qualitative compatibility tier (`Excellent match`, `Good match`, `Alternative ride`) + specific match reasons list |
| Fake driver ratings (`ride.ratingsCount \|\| 28`, `4.9` default) | [`server/models.js`](../server/models.js), [`src/components/RideDetailsModal.tsx`](../src/components/RideDetailsModal.tsx), [`src/pages/DiscoveryPage.tsx`](../src/pages/DiscoveryPage.tsx) | `ratingAverage` defaults to `0` (`ratingsCount: 0`); UI displays `"New driver (no ratings yet)"` when count is 0 |
| Hardcoded `totalSpent * 2.8` & `completedTrips * 3.4` passenger dashboard stats | [`src/pages/PassengerDashboard.tsx`](../src/pages/PassengerDashboard.tsx) | Uses backend `/api/analytics/personal` & actual booking totals + displays `CMX-2026-XXXX` reference codes instead of internal IDs |
| Hardcoded Wallet fallback array `[txn-demo-1, ₹450]` & static signature string `"SIGNATURE: HMAC-SHA256-...-COMMUTEX-VERIFIED"` | [`src/pages/WalletPage.tsx`](../src/pages/WalletPage.tsx) | Renders honest empty state when zero transactions exist and fetches genuine 64-char server HMAC signature from `GET /api/wallet/receipt/:txnId` |
| Hardcoded 42-trip fallback analytics object + emoji badge icons (`🚀`, `🌱`, `🌿`, `⭐`) | [`src/pages/AnalyticsPage.tsx`](../src/pages/AnalyticsPage.tsx) | Displays `EmptyState` when zero trips recorded; replaced emojis with Lucide icons |
| Hardcoded `"Trust Index 98 / 100"` badge | [`src/pages/SettingsPage.tsx`](../src/pages/SettingsPage.tsx) | Replaced with truthful account role & email verification status |
| Hardcoded Admin KPI fallbacks (`142`, `38`, `1420`) | [`src/pages/AdminDashboard.tsx`](../src/pages/AdminDashboard.tsx) | Loading placeholder `'—'` while fetching real metrics from `/api/admin/metrics` & `/api/admin/overview` |
| Hardcoded Route Planner cost fallback `?? 54` | [`src/pages/RoutePlannerPage.tsx`](../src/pages/RoutePlannerPage.tsx) | Replaced with `?? 0` and heuristic zone-matrix estimation notice |
| Emergency emoji `🚨` in notice banner | [`src/pages/SafetyCenterPage.tsx`](../src/pages/SafetyCenterPage.tsx) | Plain structured alert notice |

---

## 2. Static Verification Check
Ran PowerShell content scan across `src/` and `server/` (excluding `node_modules`) for `Math.random|Trust Index|14,200|14.2 tons|6,800+|COMMUTEX-VERIFIED|14280`: **0 matches returned**.
