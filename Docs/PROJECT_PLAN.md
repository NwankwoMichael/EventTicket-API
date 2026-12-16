<!--
Context & Handoff Prompt: EventTicket API


1. Completed Milestone: TalentHub API (18/18 Phases Shipped)

I have completed and deployed TalentHub API (NwankwoMichael/TalentHub-API), a production-grade recruitment platform backend. Key engineering achievements we built and verified together:
• Architecture: Domain-driven Modular Monolith (Routes -> DTOs (Zod) -> Controllers -> Services -> Repositories -> Prisma) with 30 REST endpoints across 7 modules (auth, company, job, profile, application, bookmark, notification).
• Async & Caching: Redis cache-aside reads with automatic write invalidation, Redis-backed sliding rate limiters, and a decoupled BullMQ worker container (src/worker.ts) processing async events.
• Tooling & Quality: Code-first OpenAPI 3.0 / Swagger UI (@asteasolutions/zod-to-openapi), Pino structured logging, Helmet/CORS/graceful shutdown hardening, and 22 passing Vitest + Supertest integration tests against isolated PostgreSQL/Redis instances.
• DevOps & Cloud: Multi-stage Dockerfile, 4-container docker-compose.yml (api, worker, postgres, redis), green GitHub Actions CI/CD pipeline, and live deployment behind Nginx (with gzip compression) on AWS EC2.

2. Local Hardware & Workflow Constraints (Critical — Always Keep in Mind)

• Local Machine: HP EliteBook 745 G5 (AMD Ryzen 7 PRO 2700U / Radeon Vega 10 Graphics) on Windows 10 Pro, using Ubuntu on WSL 1 (wsl --set-default-version 1).
• Strict Rule: Never enable Hyper-V / Virtual Machine Platform / WSL 2 / Docker Desktop locally, as Windows' hypervisor triggers a Code 43 GPU driver crash on this hardware.
• Working Local Dev Setup: Run Node.js/TypeScript on Windows PowerShell and Redis via WSL 1 (wsl redis-server --daemonize yes). Run Docker builds and container tests via GitHub Actions CI, GitHub Codespaces, or AWS EC2.
• Coding Style & Collaboration Preference:
	• Build incrementally in structured, clearly scoped phases (starting with a master PROJECT_PLAN.md, then defining contracts/schemas before implementing).
	• Use Prisma v7 (prisma7.config.ts + @prisma/adapter-pg), Zod v4, ESM imports (.js extensions), strict TypeScript, and clean modular separation.

3. New Project: EventTicket API

I am now starting EventTicket API—a high-concurrency event ticketing and seat reservation backend built to showcase distributed systems concepts, database transactions, pessimistic/optimistic locking, idempotency, inventory reservation, and asynchronous payment workflows.

Tech Stack & Architecture (Consistent with TalentHub)

• Stack: Node.js 22 (ESM), TypeScript (Strict), Express v5, PostgreSQL 16, Prisma v7 (@prisma/adapter-pg), Redis 7 (ioredis), BullMQ, Zod v4 + OpenAPI/Swagger, Vitest + Supertest, Docker + Docker Compose, GitHub Actions CI, Nginx, AWS EC2.
• Layered Pattern: Routes -> DTOs (Zod) -> Controllers -> Services -> Repositories (Prisma) -> PostgreSQL, plus a dedicated BullMQ worker process.

Core User Capabilities

• Organizers (ORGANIZER): Register/login, create venues, define seat layouts (sections, rows, seat numbers), create and publish events, view real-time sales/occupancy analytics, and manage refund approvals.
• Customers (CUSTOMER): Sign up/login, browse/search published events, view interactive seat maps (available, reserved, sold), reserve seats, complete ticket purchases, retrieve issued tickets, and request refunds.

Core Domain Models

• User: id, email, password, role (ADMIN, ORGANIZER, CUSTOMER), status, createdAt
• Venue: id, name, address, capacity, ownerId
• Seat: id, venueId, section, row, number (unique per venue)
• Event: id, title, description, startDate, ticketPrice, venueId, organizerId, status (DRAFT, PUBLISHED, CANCELLED, COMPLETED)
• Reservation: id, userId, eventId, seatId, expiresAt, status (PENDING, CONFIRMED, EXPIRED, CANCELLED) — exists before purchase
• Ticket: id, eventId, seatId, ownerId, reservationId, paymentIntentId, status (VALID, REFUNDED), issuedAt — exists only after verified payment

Key Distributed Systems & Concurrency Challenges to Engineer

1. Preventing Double-Booking Under Simultaneous Clicks (User A & User B click Seat A1 at the exact same millisecond):
	• Use PostgreSQL ACID Transactions with row-level locking (SELECT ... FOR UPDATE / conditional atomic updates) combined with Redis distributed seat locks (SET key val NX PX 300000) to guarantee at most one active reservation per (eventId, seatId).
	• Include automated concurrency stress tests in Vitest firing simultaneous Promise.all reservation requests for the same seat and asserting exactly one 201 Created and N 409 Conflict responses.
2. 5-Minute Seat Reservation Window & Business-Critical BullMQ Delayed Jobs:
	• Reserving Seat A1 locks it for 5 minutes (expiresAt = now + 5m) and schedules a BullMQ delayed job (delay: 300_000 ms).
	• When the 5-minute timer fires, the BullMQ worker atomically checks if the reservation is still PENDING—if unpaid, it transitions the reservation to EXPIRED, deletes the Redis lock, and releases Seat A1 back to the available pool.
3. Idempotency Keys (Idempotency-Key Header):
	• Protect reservation and checkout/refund endpoints against network retries and duplicate submissions using Redis/DB-backed idempotency keys.
4. Real Asynchronous Payment Workflow via Stripe Webhooks (Test Mode):
	• Integrate Stripe Checkout / PaymentIntents (Test Mode) + Stripe Webhook (POST /webhooks/stripe) with raw-body signature verification (stripe.webhooks.constructEvent).
	• Only upon verified payment_intent.succeeded webhook delivery does the system atomically mark the Reservation as CONFIRMED, mint the Ticket record in PostgreSQL, and cancel/ignore the pending BullMQ expiration job.
	• Support Stripe refunds (stripe.refunds.create + charge.refunded webhook) to release seats or mark tickets REFUNDED.

4. Immediate Next Step

Let's start with Phase 1: Master Project Plan (PROJECT_PLAN.md), Repository Scaffold, and Prisma v7 Relational Schema (including unique constraints and indexes designed for race-condition safety).

 -->

NEW PROJECT: EventTicket API

## Phase 0: System Design & Planning

In this phase, I will define:

-- Buisness Problem:

1. How does the system prevent double booking?
2. How does the system reserve seats?
3. How does the system expire reservations?
4. How does the system process purchases?
5. How does the system handle concurrent users?

--Domain Model:

1. User
2. Organizer
3. Venue
4. Event
5. Seat
6. Reservation
7. Ticket
8. Payment

and define how they relate

-- Reservation Lifecycle:
AVAILABLE -> RESERVED -> PURCHASED
&&
AVAILABLE -> RESERVED -> EXPIRED

-- Event Lifecycle
DRAFT -> PUBLISHED -> OPEN_FOR_SALES -> SOLD_OUT -> COMPLETED
&&
CANCELLED

-- Ticket Lifecycle:
GENERATED -> ACTIVE -> USED
&&
ACTIVE -> REFUNDED

----------- Step 1: Define User Roles -----------

## CUSTOMER

can:
Register
Login
Browse Events
View Venue Layout
Reserve Seats
Purchase Tickets
View Tickets
Cancel Reservations
Request Refunds

## ORGANIZER

can:
Register
Login
Create Venue
Create Events
Manage Events
Publish Events
View Sales Metrics
Manage Refund Requests

## ADMIN

can:
Manage Users
Manage Events
Manage Venues
Monitor Platform
Handle Disputes

----------- Step 2: Define Core Domain Objects -----------
The system revolves around seven(7) core entities

User:

User
.
. -- Customer
.
. -- Organizer
.
. -- Admin

Venue:

Represents where an event occurs (e.g., Eko Convention Center)

Contains:

1. Capacity
2. Sections
3. Seats

Venue Rules

- One Organizer can own many Venues

- One Venue can host maany Events

- One Event belongs to one venue

Event:

Example: Davido live in Lagos

Belongs to:

1. Venue
2. Organizer

Event Capacity Rule:
Total Sellable Seats = Venue Seat Count

Example:
Venue Capacity: 500
Maximum Tickets Sold: 500

Seat:

Example:

1. VIP-A-12
2. Regular-C-47

A seat belongs to:
Venue

Reservation:

Temporary hold:

Example:

- Reserve Seat A12 -> Valid for 5 minutes

Reservation Expiry Workflow:

Customer reserves Seat A12
|
V
Reservation Created
|
V
BullMQ Delayed Job Scheduled (5 minutes)
|
+---------> Payment Completed
| |
| V
| Expiry Job Cancelled
| |
| V
| Ticket Generated
|
V
Reservation Expired
|
V
Seat Returns To AVAILABLE

Ticket:

Proof of ownership
Created only after successful payment.

Payment:

Represents purchase completion.

----------- Step 3: Define Relationships -----------

User
.
. --- Creates --- Events
.
. --- Purchases ---> Tickets

Venue
.
. ... Contains ---> Seats

Event
.
. --- Uses ---> Venue
.
. --- Owns ---> Tickets

Seat
.
. --- Reserved By ---> Reservation
.
. --- Assigned To ---> Ticket

Reservation
.
. ---Generates ---> Ticket

Payment
.
. --- Confirms ---> Ticket

----------- Step 4: Reservation Lifecycle -----------

(This is the heart of the project.)
A seat can never jump directly from:
AVAILABLE --> SOLD

instead:
AVAILABLE
.
.
RESERVED
.
. ------> EXPIRED
.
.
PURCHASED

Example Scenario:
Customer clicks: Seat A12

System:

- Creates Reservation
- Expires in 5 minutes

Seat becomes:
RESERVED
(not sold)

----------- Step 5: Define Reservation Rules -----------

Critical business rules

Rule 1:
One reservation per seat
Example:
Seat A12 reserved, nobody else can reserve A12

Rule 2:
Reservation expire:
Example:
5 minutes
No payment?
Reservation deleted

Rule 3:
Purchase finalizes Ownership

RESERVED -> PURCHASED

----------- Step 6: Payment Lifecycle -----------

I will just design the flow first and integrate Stripe later

Reservation Created
.
.
Payment Initiated
.
. ---> Failed
.
.
Paid
.
.
Ticket Generated

Future Payment Integration:

Payment Strategy
Phase 0: Mock Payment Service

Future: Stripe

----------- Step 7: Concurrency Problem -----------

The entire reason for building this project.
Scenario:
Customer A
Customer B

Click Seat A12

Same second

Without protection:
Two tickets (Bad)

System must answer:
Who wins?

This will be solved later with:
Transactions
Redis Locks
Database Constraints

But problem is defined now.

----------- Step 8: Define Modules -----------

auth
users
venues
events
seats
reservations
payments
tickets
health

----------- Step 9: Define What makes EventTicket Impressive -----------

The project is NOT:
Create Event
Buy Ticket

The project is:
Prevent Double Booking
Manage Seat Reservations
Handle Expiration
Guarantee Ticket Ownership
Process Concurrent Requests

----------- Step 10: System Design Challenge -----------

1. The core engineering challenge is guaranteeing that a seat can only be sold once, even when multiple users attempts to reserve the same seat simutaneously.

2. The system must ensure consistency through database transactions, Redis locking Strategies, reservation expiration handling, and strict ownership validation.

----------- Step 11: High-Level Architecture -----------

At a very high level:

CLient
.
.
EventTicket API
.
. +--- PostgreSQL
.
. +--- Redis
.
. +--- BullMQ ..> Reservation Expiry Jobs

..................................................

## Phase 1:

<!--

Future Releases

Here's the release roadmap I'd follow.

v0.1.0
System Design Complete

Phase:

Phase 0
v0.2.0
Foundation & Architecture

Includes:

Express
TS
Prisma
Redis
Docker
Folder Structure

Phase:

Phase 1

Commit:

feat(phase-1): initialize project foundation and architecture setup
v0.3.0
Authentication & RBAC

Phase:

Phase 2

Commit:

feat(auth): implement JWT authentication and role-based access control
v0.4.0
Venues & Events

Phase:

Phase 3

Commit:

feat(events): add venue and event management workflows
v0.5.0
Seat Management

Phase:

Phase 4

Commit:

feat(seats): implement venue seating and availability management
v0.6.0

The first major engineering milestone.

Reservation Engine

Phase:

Phase 5

Commit:

feat(reservations): introduce seat reservation workflow with expiry support

Merge:

✅ Yes

Release:

✅ Yes

v0.7.0

The project's biggest technical milestone.

Concurrency Protection

Phase:

Phase 6

Commit:

feat(concurrency): prevent double booking with transactions and locking strategies

This is the release recruiters will love.

v0.8.0
Payment Flow

Commit:

feat(payments): add purchase flow and ticket generation workflow
v0.9.0
Background Processing

Commit:

feat(worker): automate reservation expiration using BullMQ jobs
v1.0.0

Production Release

Includes:

Swagger
Testing
Docker
CI/CD
AWS
Health Checks

Commit:

release(v1): production-ready event ticketing platform

Phase 1
Project Foundation

We'll implement:

Express
TypeScript
Prisma
PostgreSQL
Redis
Docker

plus:

Folder Structure
Error Handling
Logger
Environment Validation
Phase 2
Authentication & RBAC

Roles:

CUSTOMER
ORGANIZER
ADMIN

Features:

Register
Login
JWT
RBAC
Phase 3
Venues & Events

Organizers can:

Create Venue
Create Event
Publish Event

Customers can:

Browse Events
Browse Venues
Phase 4
Seat Management

This is where the interesting stuff starts.

We'll build:

Seat Maps
Sections
Rows
Seat Availability
Phase 5
Reservation Engine

The star of the project.

We'll implement:

Reserve Seat
Release Seat
Expiration
Reservation Tracking

Using:

Redis
BullMQ
Phase 6
Concurrency Protection

This phase is why we're building this project.

We'll implement:

Transactions
Race Condition Prevention

and answer:

What happens when two users click the same seat?
Phase 7
Mock Payment Workflow

We'll simulate:

Payment Started
Payment Succeeded
Ticket Created

without introducing Stripe yet.

Phase 8
Ticket Generation

We'll implement:

Purchased Tickets
Ticket Ownership
QR Token Preparation
Phase 9
Background Processing

BullMQ will handle:

Reservation Expiry
Payment Timeout
Ticket Email Jobs
Phase 10
OpenAPI Documentation

Exactly like TalentHub.

Swagger
OpenAPI
Zod
Phase 11
Integration Testing

We'll verify:

Reservation Flow
Purchase Flow
Concurrency Rules
Auth
RBAC
Phase 12
Production Deployment
Docker
GitHub Actions
AWS EC2
Nginx
Health Checks
 -->
