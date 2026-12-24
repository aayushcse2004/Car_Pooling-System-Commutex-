# CommuteX — Performance & Scalability Benchmark Report

**Document ID:** PERF-REP-2026-002  
**Audit Date:** December 14, 2026  
**Benchmark Harness:** Node.js v26 High-Resolution Timer (`performance.now()`) & Vite v7.3.8 Rollup Analyzer  

---

## 1. API Endpoint Latency Benchmarks (Simulation Mode)

Measured across 30 sequential keep-alive HTTP requests per endpoint on `127.0.0.1`:

| Endpoint | Method | Average Latency | p50 (Median) | p95 Latency | p99 Latency |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/api/health/live` | GET | 5.02 ms | 2.41 ms | 7.07 ms | 70.15 ms |
| `/api/rides?from=Kondapur` | GET | 2.76 ms | 1.94 ms | 3.09 ms | 25.32 ms |
| `/api/fares/calculate-split` | POST | 3.51 ms | 2.18 ms | 9.55 ms | 30.29 ms |
| `/api/ai/parse-query` | POST | 2.05 ms | 1.86 ms | 3.14 ms | 3.75 ms |
| `/api/carbon/summary` | GET | 1.75 ms | 1.66 ms | 2.68 ms | 2.73 ms |

*Note: Metrics above measure Express middleware, validation, matching, and in-memory service latency. Live MongoDB network RTT in connected mode adds database query latency dependent on replica proximity and index hits (indexes are configured in `server/models.js` on all hot queries).*

---

## 2. Algorithmic Performance Benchmarks

### 2.1 Constrained Route Insertion Heuristic (`server/routePlanner.js`)
Evaluated across 50 iterations per preset scenario:

| Scenario | Passengers | Total Stops | Average Execution | p95 Execution |
| :--- | :--- | :--- | :--- | :--- |
| Kondapur $\to$ Financial District | 2 Passengers | 6 Stops | **0.285 ms** | **0.773 ms** |
| Miyapur $\to$ Cyber Towers (Tight Window) | 1 Passenger | 4 Stops | **0.054 ms** | **0.088 ms** |
| Capacity Limit Rejection Test | 2 Passengers | 6 Stops | **0.157 ms** | **0.219 ms** |

### 2.2 Split Fare Engine Throughput (`server/services/fareService.js`)
- **20,000 compound calculations** (10,000 equal splits + 10,000 distance-proportional splits with zero-residual balancing): **29.92 ms** total (**~668,548 ops/sec**).

---

## 3. Production Client Bundle Analysis (`vite build`)

Post Tailwind CSS v4 integration build output (`tsc -b && vite build`, 1,671 modules transformed in 6.92s):

| Asset | Raw Size | Gzip Size | Notes |
| :--- | :--- | :--- | :--- |
| `dist/index.html` | 1.53 kB | 0.78 kB | PWA manifest link, Google Fonts preconnect, Service Worker bootstrap |
| `dist/assets/index-SYRiUmN8.css` | 71.88 kB | 11.36 kB | Full Tailwind CSS v4 utilities + `@custom-variant dark` |
| `dist/assets/index-CqOLFtPV.js` | 476.50 kB | 120.44 kB | Single bundle containing React 19, Lucide icons, and all 11 views |
| **Total Client Payload** | **549.91 kB** | **132.58 kB** | Well within 200 kB gzip budget for mobile networks |

### Optimization Recommendations
1. Add route-level `React.lazy` / `Suspense` code-splitting in `src/App.tsx` for `AdminDashboard` and `AnalyticsPage` to reduce initial JS parse size further below 100 kB gzip.
2. Add Redis caching for corridor `/api/rides` discovery queries under high concurrent load in connected mode.
