# Phase 2: Database Design & Security Decisions

## 1. Relational Schema & Inventory Modeling

- **Physical vs Event-Scoped Inventory (`Seat` vs. `EventSeat`):** Physical seats belong to a `VenueSection` (`@@unique([sectionId, row, number])`), while sellable inventory and pricing belong to `EventSeat` (`@@unique([eventId, seatId])`). This allows one venue to host multiple events with independent seat states (`AVAILABLE`, `RESERVED`, `SOLD`) and optimistic locking (`version`).
- **Multi-Seat Atomic Reservations (`Reservation` + `ReservationItem`):** A customer can lock multiple seats in a single atomic transaction (`PENDING` -> `CONFIRMED` | `EXPIRED` | `CANCELLED`). Expired reservations are preserved for auditability and dispute resolution rather than deleted.
- **Partial Unique Indexes for Concurrency & Refund Safety:**
  - `tickets_active_event_seat_unique_idx`: Enforces `UNIQUE ("eventSeatId") WHERE status IN (`ACTIVE`, `USED`)`, guaranteeing at most one active ticket entitlement per seat while preserving historical `REFUNDED`/`CANCELLED` ticket records.
  - `payments_succeeded_reservation_unique_idx`: Enforces `UNIQUE ("reservationId") WHERE status = `SUCCEEDED``, allowing multiple failed paymnent retries per reservation while strictly blocking duplicate successful charges.

  ## 2. Authentication, RBAC & Account Lifecycle Security
  - **Role Boundaries:** Public registration (`POST /auth/register`) permits only `CUSTOMER` and `ORGANIZER` roles via strict Zod enum validation (`.strict()` rejects unknown fields). `ADMIN` accounts cannot be self-registered.
  - **Credential Hygiene:** Passwords are hashed with `bcryptjs` (12 salt rounds). `passwordHash` is excluded from all repository projections (`safeUserSelect`), logs, and JWT payloads (`{ userId, role }`).
  - **Real-Time Account Enforcement (`protectRoute`):** Every authenticated request re-verifies the user's `status` in PostgreSQL so newly `SUSPENDED` or `DEACTIVATED` accounts lose API access immediately (`403 Forbidden`) without waiting for JWT expiration.
