# CommuteX 2.0 — System Architecture

## 1. System Overview

CommuteX 2.0 is an enterprise-grade carpooling and corridor ride-sharing platform architected for reliability, determinism, data privacy, and rapid deployment. It provides both zero-dependency demonstration capabilities (Simulation Mode) and a fully resilient persistent database topology (Connected MongoDB Mode).

```mermaid
flowchart TD
    subgraph ClientLayer["Client Layer (PWA / React 19)"]
        UI["React 19 + TypeScript Client"]
        SW["Service Worker (Cache / Offline)"]
        Manifest["Web App Manifest"]
    end

    subgraph APILayer["API Gateway & Middleware Layer (Express)"]
        AuthMiddleware["JWT / Role Auth Guard"]
        RateLimiter["Rate Limiting & CORS"]
        AuditMiddleware["Structured JSON Audit Logger"]
    end

    subgraph ServiceLayer["Domain Services Layer"]
        Matching["Matching Engine<br/>(matchingEngine.js)"]
        Routing["Route Optimization Heuristic<br/>(routePlanner.js)"]
        Fare["Split Fare Engine<br/>(fareService.js)"]
        Emergency["SOS & Safety Service<br/>(emergencyService.js)"]
        Wallet["Wallet & Payment Gateway<br/>(walletService.js)"]
        Email["Email Verification Service<br/>(emailService.js)"]
        Carbon["Carbon Accounting Service<br/>(carbonService.js)"]
    end

    subgraph StorageLayer["Data & Persistence Layer"]
        DualEngine{"Dual Storage Adapter"}
        SimStore["In-Memory Reactive Store<br/>(Zero-Config)"]
        MongoStore[("MongoDB 7.0<br/>(Mongoose Schemas)")]
    end

    ClientLayer --> APILayer
    APILayer --> ServiceLayer
    ServiceLayer --> DualEngine
    DualEngine -->|STORAGE_MODE=simulation| SimStore
    DualEngine -->|STORAGE_MODE=connected| MongoStore
```

---

## 2. Core Architectural Principles

1. **Separation of Concerns**: Business logic is decoupled from HTTP handlers into isolated, testable domain service modules under `server/services/`.
2. **Determinism First**: Matching scores, detour calculations, and split fares are strictly deterministic and reproducible.
3. **Defense in Depth**: Every state modification validates authorization on the backend; the client never dictates authoritative fares or verification states.
4. **Dual-Mode Graceful Degradation**: When a production database or external payment provider is absent, the system operates in an authenticated simulation mode with zero runtime crashes.

---

## 3. Domain Services Specifications

### 3.1 Split Fare Engine (`server/services/fareService.js`)
- **Equal Sharing Policy**: $\text{Fare per passenger} = \lfloor \frac{\text{Total Cost}}{\text{Passenger Count}} \rfloor + \text{Remainder distributed to first passenger}$.
- **Distance-Weighted Policy**: Allocation based on actual pickup-to-dropoff segment kilometres relative to total passenger-kilometres.
- **Rounding Invariant**: $\sum_{i=1}^n \text{share}_i \equiv \text{Total Allocated Fare}$.

### 3.2 SOS Emergency & Safety Service (`server/services/emergencyService.js`)
- State machine: `TRIGGERED` $\to$ `CONTACTS_NOTIFIED` $\to$ `ADMIN_ESCALATED` $\to$ `RESOLVED`.
- Captures snapshot of: driver identity, vehicle registration, confirmed passenger manifest, last reported coordinates, and timestamp.
- Dispatches emergency payload to configured trusted contacts with explicit provider status (Live SMS vs Simulated Log).

### 3.3 Email Verification Service (`server/services/emailService.js`)
- Generates 256-bit entropy token using `node:crypto.randomBytes(32)`.
- Stores hex SHA-256 hash in database with a 24-hour TTL index.
- Enforces single-use invalidation upon verification.

### 3.4 Wallet & Payment Service (`server/services/walletService.js`)
- Maintains an auditable double-entry transaction log for each user.
- Supports direct peer cost sharing, wallet balance deductions, and Razorpay HMAC-SHA256 signature verification.
- Idempotency key tracking prevents duplicate charges.

### 3.5 Carbon Accounting Service (`server/services/carbonService.js`)
- Verified emission factors:
  - Average single-occupancy vehicle: $0.18\text{ kg } CO_2/\text{km}$.
  - Average fuel consumption avoided: $0.08\text{ L petrol}/\text{km}$.
  - Tree absorption benchmark: $21\text{ kg } CO_2/\text{tree-year}$.

---

## 4. Progressive Web Application (PWA) Architecture

- **Manifest (`public/manifest.json`)**: Configures display as `standalone`, theme color `#0f172a`, and adaptive high-res application icons.
- **Service Worker (`public/sw.js`)**:
  - Implements static asset precaching for UI assets.
  - Implements network-first strategy for dynamic `/api/` calls with fallback JSON responses when offline.
  - **Zero-Storage Rule**: Authentication tokens, private chats, identity documents, and payment signatures are explicitly bypassed and never stored in client-side caches.
