# CommuteX 2.0 — Security & Privacy Architecture Plan

## 1. Overview & Threat Model

CommuteX handles sensitive passenger locations, daily commute schedules, driver identity documents, payment transactions, and emergency contacts. This document establishes the security architecture, threat model, and defense mechanisms implemented across the platform.

```mermaid
flowchart TD
    subgraph Threats["Threat Vectors"]
        T1["IDOR & Broken Access Control"]
        T2["Unauthorized Location Surveillance"]
        T3["Payment Tampering & Replay Attacks"]
        T4["Emergency SOS Abuse & Spoofing"]
        T5["Document & PII Exfiltration"]
    end

    subgraph Defenses["Security Defenses in CommuteX"]
        D1["Role & Ownership Verification Middleware"]
        D2["Expiring Cryptographic Trip-Share Tokens"]
        D3["HMAC-SHA256 Signature & Idempotency Keys"]
        D4["Accidental Activation Guard & Trip-Only SOS"]
        D5["Restricted Storage & Hashed Sensitive Tokens"]
    end

    T1 --> D1
    T2 --> D2
    T3 --> D3
    T4 --> D4
    T5 --> D5
```

---

## 2. Threat Analysis & Mitigations

| Threat Category | Potential Impact | CommuteX Mitigation Strategy |
| :--- | :--- | :--- |
| **Insecure Direct Object Reference (IDOR)** | Attackers modifying other users' rides or bookings | Every route checking `req.user.id` against resource owner (`booking.passenger`, `ride.driver`) or requiring `role: 'admin'`. |
| **Location Surveillance & Stalking** | Malicious tracking of user commute habits | Live trip tracking uses 12-hour expiring tokens (`tripShareSchema`) stored as SHA-256 hashes with TTL auto-deletion; no public unauthenticated location endpoints. |
| **Payment Signature Manipulation** | Forging paid status without payment gateway confirmation | Server-side HMAC-SHA256 signature verification matching `orderId|paymentId` against server secret; frontend cannot mark payments as completed. |
| **Concurrent Seat Overbooking** | Race condition booking the last seat simultaneously | Unique database index constraint on `bookingSchema.activePairKey` combined with atomic seat decrement operations. |
| **Emergency SOS Spoofing** | False alarms flooding administrative desks | SOS triggering requires active confirmed booking ID and authenticated user; status updates are append-only in audit logs. |
| **Credential & Document Exposure** | Driver's License or RC number leaked publicly | Sensitive verification URLs are access-controlled behind admin authentication; raw passwords stored as bcrypt/scrypt hashes and excluded by default (`select: false`). |

---

## 3. Cryptographic Standards

- **Session Tokens**: JWT signed with minimum 256-bit secret key, carrying standard claims (`sub`, `role`, `iat`, `exp`).
- **Payment Verification**: HMAC-SHA256 digital signature computation:
  $$\text{Signature} = \text{HMAC-SHA256}(\text{order\_id} \parallel \text{"\|"} \parallel \text{payment\_id}, \text{SecretKey})$$
- **Trip-Sharing Tokens**: High-entropy 32-byte tokens generated via `node:crypto.randomBytes(32)`; only SHA-256 digest is stored in the database.
- **Email Verification Tokens**: Single-use cryptographic tokens with a 24-hour expiration window.

---

## 4. Privacy & Data Minimization Policies

1. **Expiring Access**: Trip share links automatically expire after 12 hours (or user-chosen window) and are permanently purged via MongoDB TTL indexes.
2. **Consent-Based Sharing**: Location tracking is only active during an in-progress ride and requires explicit user opt-in (`emergencySharingEnabled`).
3. **No Third-Party Tracker Exposure**: No third-party ad networks or tracking pixels are included in the bundle.
4. **Audit Trail**: Administrative actions (driver approvals, dispute resolutions, emergency escalations) generate immutable `AuditLog` records containing timestamp, actor ID, IP address, and change details.
