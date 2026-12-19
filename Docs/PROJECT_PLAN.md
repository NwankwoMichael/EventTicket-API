<!--

Core Domain Models

• User: id, email, password, role (ADMIN, ORGANIZER, CUSTOMER), status, createdAt
• Venue: id, name, address, capacity, ownerId
• Seat: id, venueId, section, row, number (unique per venue)
• Event: id, title, description, startDate, ticketPrice, venueId, organizerId, status (DRAFT, PUBLISHED, CANCELLED, COMPLETED)
• Reservation: id, userId, eventId, seatId, expiresAt, status (PENDING, CONFIRMED, EXPIRED, CANCELLED) — exists before purchase
• Ticket: id, eventId, seatId, ownerId, reservationId, paymentIntentId, status (VALID, REFUNDED), issuedAt — exists only after verified payment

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

## Phase 1: Foundation & Architecture

This phase lays down every technical decision before business features begin. The goal is to create the production-ready skeleton of the application

----------- Step 1: Final Technology Stack -----------
Runtime:
Node.js 22
TypeScript

API Framework:
Express 5

Validation:
Zod

Database:
PostgreSQL
Prisma

Cache & Locks:
Redis
ioredis

Queues
BullMQ

Documentation:
OpenAPI 3
Swagger UI

Testing:
Vitest
Supertest

Logging:
Pino

Infrastructure:
Docker
Docker Compose

----------- Step 2: User Roles -----------

enum UserRole ={
"CUSTOMER" "ORGANIZER" "ADMIN"
}

----------- Step 3: Folder Structure -----------

src/
├── modules/
│
│ ├── auth/
│ ├── users/
│ ├── venues/
│ ├── events/
│ ├── seats/
│ ├── reservations/
│ ├── payments/
│ ├── tickets/
│ └── health/
│
├── shared/
│ ├── config/
│ ├── docs/
│ ├── errors/
│ ├── lib/
│ ├── middleware/
│ └── utils/
│
├── app.ts
├── server.ts
└── worker.ts

----------- Step 4: Shared Infrastructure Components -----------

Prisma Client
Redis Client
BullMQ Queue
BullMQ Worker
Logger

----------- Step 5: Environment Variables -----------

NODE_ENV=development
PORT=5010
DATABASE_URL="postgresql://postgres:DOTHRAKIAN@localhost:5432/EventTicket_DB?schema=public"

REDIS_URL="redis://localhost:6379"

JWT_ACCESS_SECRET=my_super_safe_secret

CORS_ORIGIN=

RESERVATION_EXPIRY_MINUTES=5

OPENAPI_VERSION=

----------- Step 6: Global Error Strategy -----------
Create:
AppError:

export interface AppErrorOptions {
code?: string | undefined;
errors?: Record<string, unknown> | undefined;
}

export class AppError extends Error {
public readonly statusCode: number;
public readonly status: string;
public readonly code?: string | undefined;
public readonly errors?: Record<string, unknown> | undefined;

constructor(statusCode: number, message: string, options?: AppErrorOptions) {
super(message);
this.statusCode = statusCode;
this.status = statusCode < 500 ? "fail" : "error";

    if (options?.code !== undefined) {
      this.code = options?.code;
    }

    if (options?.errors !== undefined) this.errors = options?.errors;

    Object.setPrototypeOf(this, new.target.prototype);

    // Error.captureStackTrace(this, this.constructor)

}
}

ValidationError
AuthenticationError
AuthorizationError
NotFoundError
ConflictError
DatabaseError
formatZodError
JWTExpiredError
JWTInvalidError

----------- Step 7: Response Convention -----------

Success:
{
"success": true,
"data": {}
}

Failure:
{
"success": false,
"message": "..."
}

----------- Step 8: Define BullMQ Responsibility -----------

In this phase, I'll define:

BullMQ is for:

1. Reservaion Expiry
2. Future Payment Timeout
3. Future Notifications Jobs

Not for caching. Not for locking. Not auth

----------- Step 9: Define Redis Responsibility -----------

Redis is responsible for:

1. Seat Reservation Locks
2. Rate Limiting
3. Future Caching

Not permanent storage.

----------- Step 10: Define PostgreSQL Responsibility -----------

PostgreSQL is responsible for:

1. Users
2. Events
3. Venues
4. Seats
5. Reservations
6. Tickets
7. Payments

Always the source of truth

----------- Step 11: Docker Strategy -----------

1. Containers:
2. eventticket-api
3. eventticket-worker
4. postgres
5. redis

----------- Step 12: Health Monitoring -----------
I'm going to expose:

1. GET /eventticket/v1/system/health
2. GET /eventticket/v1/system/health/db

even before future development

What Success Looks Like:
At the end of Phase 1:

No Auth
No Events
No Reservations
No Payments

But I should have:
-- A production-grade backend foundation
running locally through docker

<!--

Reset local dev schema, create a clean, tracked prisma/migrations/baseline:
npx prisma migrate reset --force --config prisma7.config.ts
npx prisma migrate dev --name init_foundation --config prisma7.config.ts
npm run prisma:generate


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
