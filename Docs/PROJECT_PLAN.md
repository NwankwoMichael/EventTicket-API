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

## Phase 2: Relational Schema, Authentication & User Management

---- Part A: RELATIONAL SCHEMA & DATA INTEGRITY

----------- Step 2.1: Finalize Domain Relationships -----------
Revisiting Phase 0:
I identified:

User
Organizer
Venue
Event
Seat
Reservation
Ticket
Payment

I would refine the model slightly.

User
Venue
VenueSection
Seat
Event
EventSeat
Reservation
ReservationItem
Payment
Ticket

Both EventSeat & ReservationItem would be important for future concurrency handling.

Why EventSeat?
Consider a physical venue: Seat A12 (That seat might be used for):
Event 1: Music Concert
Event 2: Technology Conference
Event 3: Comedy Show

Seat availability should not be stored globally against the physical seat.

Instead, availability belongs to:
Event + Seat

This is where EventSeat becomes valuable.

Your physical seat exists once, but its booking state exists independently for each event.

----------- Step 2.2: Define User Model -----------

I already started:

model User {
id String @id @default(uuid()) @db.Uuid
email String @unique
password String
role UserRole @default(CUSTOMER)

    createdAt DateTime @default(now())
    updateAt DateTime @updateAt

}

I would extend design to consider status

For example:
enum UserStatus {
ACTIVE SUSPENDED DEACTIVATED
}

Questions to document:

1. Can suspended users log in?
   I would say yes, but suspended users shouldn't be able to carry out any operation while logged in. The frontend UI should display a modak "Your account has been suspended" when user tries to click any operational button. Or for a simpler approach, suspended users cannot authenticate.

2. Can organizers register themselves?
   Yes, an organizer should be able to register themselves, through public public registration.

3. Who can create ADMIN accounts?
   Owner of the platform. I.e., ADMIN accounts cannot be created through public registration.

4. Can users change their role?
   Users cannot update their roles

5. What happens to reservations when a customer account is suspended?
   Any reservation made by a customer whose account later got suspended should be cancelled but remain recorded, and if payment has be successfully made, payment should be refunded and ticket cancelled. Already suspended accounts shouldn't be able to make reservations.

----------- Step 2.3: Define Venue Relationships -----------

Organizer -> Venue -> VenueSection -> Seat

Relationships

- One Organizer can manage multiple Venues.
- One Venue has multiple Sections.
- One Section has multiple Seats.
- Each Seat belongs to one Section.
- A venue can host multiple Events.

Questions:

1. Can two Organizers jointly manage a Venue?
   Yes two organizers should be able to manage one venue as one venue can has multiple sections making it possible for two organizer covering separate sections to manage the same venue. But for now, one organizer owns a venue

2. Can an orgainizer create an event at another organizer's venue?
   No

3. Can seats be deleted after tickets have been sold?
   No, absolutely not!

4. Can a venue's seating layout change after an event is published?
   Yes, but historical ticket integrity must be preserved.

----------- Step 2.4: Define Event Model -----------

Proposed fields:
id
organizerId
venueId
title
description
slug
startsAt
endsAt
status
createdAt
updatedAt

Relationships

Organizer -> Event -> EventSeat -> Seat

Event lifecycle
From Phase 0:
DRAFT -> PUBLISHED -> OPEN_FOR_SALES -> SOLD_OUT -> COMPLETED

Additional state:
CANCELLED

Important design decision
SOLD_OUT should be treated as a derived availability condition, rather than necessarily storing it as an event lifecycle status.

Why?
An event can become sold out and subsequently regain availability if an unpaid reservation expires.

Therefore:
Event Status = OPEN_FOR_SALES

While:
Available Seats = 0
can indicate that no seats are currently available.
This prevents coupling the event's lifecycle to temporary inventory conditions.

----------- Step 2.5: Define EventSeat -----------
This is arguably the most importnt part of the database design.

Conceptually:
EventSeat {
id
eventId
seateId
price
status
}

Possible statuses:

enum EventSeatStatus {
AVAILABLE
RESERVED
SOLD
}

I will also be storing the currency associated with prices

Critical constraint:
@@unique([eventId, seatId])

This means that each physical seat can have only one inventory record for a particular event. However, this constraint prevents duplicate EventSeat inventory records. It does not, by itself, prevent two concurrent reservations against the same EventSeat.
That will be solved separately using transactional state changes and database protections.

----------- Step 2.6: Reservation & ReservationItem -----------

Initially the plan was:
One Reservation -> One Seat

But what happens when someone wants to reserve three seats together?

Example: A12 A13 A14

Hence, I'm designing for multiple seats per reservation.

Reservation
id
userId
eventId
status
expiresAt
createdAt
updatedAt

ReservationItem
id
reervationId
eventSeatId
priceSnapshot

Relationship
Customer -> Reservation -> ReservationItem -> EventSeat

This structure supports reserving several seats as one logical operation

Important Questions

1. Must all requested seats be available?
   Reservation should be atomic(either all are available or none is).

2. Can a reservation partially succeed?
   Either all requested sets are reserved or none are

3. Do all seats expire together
   Every item shares the reservation's expiration deadline

4. Can a customer maintain multiple active reservations?
   Expired reservations cannot be revived.

5. Can an expired reservation be restored?
   Customer must obtain a new reservation after expiration

This will become central to the transaction design

----------- Step 2.7: Define Reservation Status -----------

enum ReservationStatus {
PENDING CONFIRMED EXPIRED CANCELLED
}

Lifecycle

PENDING -> CONFIRMED OR PENDING -> EXPIRED OR PENDING -> CANCELLED

Important distinction:
Expired reservation records will be preserved rather than deleting them.

Instead of:
Reservation expires -> DELETE

Use:
Reservation expires -> status = EXPIRED -> Release inventory

Why?
Because EventTicket needs to preserve the history of reservation attempts, especially when investigating payment disputes or concurrency problems.

----------- Step 2.8: Define Payment Model -----------

Fields:
id
reservationId
userId
amount
currency
status
provider
providerReference
idempontencyKey
createdAt
updatedAt

Payment statuses

enum PaymentStatus {
PENDING
PROCESSING
SUCCEEDED
FAILED
REFUNDED
}

Key design questions

1. Can one reservation have multiple payment attempts?
   Yes, but there can only be one successful payment

2. What happens if payment succeeds after reservation expiration?

3. How do I prevent duplicate payment processing
   I will ensure that my Stripe webhook is idempotent i.e, once the webhook hits my endpoint, the first thing my system does is to extract the payload via payment.intent, then my database is queried for payment Id that matches this stripe payload. If a match is found, the whole process is short-circuited and the server acknowledges with a 200 OK response.

4. How are refunds represented?

5. What happens when a payment provider sends the same webhook repeatedly?
   Just like the answer number 3... a unique idempotency key will be part of the strategy that ensures that no matter how many retries(as Stripe webhook have a try atleast once model) there can only be one successful purchase fulfilment.

----------- Step 2.9: Define Ticket Model -----------
Fields:
id
eventId
eventSeatId
reservationId
paymentId
ownerId
ticketCode
status
issuedAt
usedAt

Possible statuses:

enum {
ACTIVE
USED
CANCELLED
REFUNDED
}

Important database rule
Multiple valid ticket entitlements for the same event seat must be prevented.
This requires careful consideration of uniqueness constraints, especially when refunds and historical records are involved.

For example, a simple:

1. @@unique([eventSeatId])

prevents multiple ticket records referencing one EventSeat.
Which is appropriate when v1 permanently associates one issued ticket with a seat, even after refund.

For Phase 2, I will document the chosen policy explicitly rather than assuming refunds automatically makes seats available again.

---- Part B: AUTHENTICATION & USER MANAGEMENT

After defining the relational contracts, next is the implementation of identity
----------- Step 2.10: Separate Auth and Users Modules -----------
I recommend having both modules from the beginning.

## Auth Module

Responsible for:
Register
Login
JWT Generation
Password Verification

## User Module

Responsible for:
Get Current User
Get User By ID (ADMIN)
Update Account
Change Password
Deactivate Account
Suspend User (ADMIN)

Important rule:
Neither module should duplicate database operations unnecessarily.
For example, defined:

1. findUserByEmailDB()
2. findUserByIdDB()
3. createUserDB()
4. updateUserDB()

inside the User repository, can be reused by Authentication Services.

----------- Step 2.11: Registration DTOs -----------

Create:
RegisterSchema

Example input:
{
"email": "customer@example.com",
"password": "StrongPassword123!",
"role": "CUSTOMER"
}

Allowed registration roles:
CUSTOMER
ORGANIZER

Forbidden:
ADMIN

Validation questions

- What password length should be accepted?
  A minimum of 8, A better approach would be to use z.string();
- Should emails be normalized?
  Yes, to promote consistency. use z.email()
- Can inactive users register again using same email?
  No.
- Can clients submit arbitary fields?
  No i.e., why I will use z.enum() and reject unexpected fields

I will engineer a password-hashing strategy before persisting credentials

----------- Step 2.12: Password Hashing -----------
I will stick to bycryptJs

-- Password would be hashed during registration so user accounts are not vulnerable in the case of an attack on the database as this is an irreversable/ one-way action.

-- Password would be verified during login i.e., password input (which will be hashed) would be compared with the already saved hashedPassword.

-- Hashed password is never going to be returned.

-- Password is never to be logged.

-- Password hashes is never included in JWT payloads.

----------- Step 2.13: JWT Contract -----------

JWT claims:

interface JwtUserPayload {
userId: string;
role: UserRole
}

Authenticated request user

interface AuthenticatedUser {
id: string;
email: string;
role: UserRole;
status: UserStatus;
}

Middleware workflow

Receive Bearer Token
.
.
Verify Signature & Expiration
.
.
Reade decoded.userId
.
.
Query User
.
.
Verify Account Status
.
.
Attach User to req.currentUser

Then controllers use:

1. req.currentUser.id

not:
req.currentUser!.userId

----------- Step 2.14: Authentication Middleware -----------
I'll implement:
protectRoute

Responsibilities:

1. Extract Bearer token.
2. Reject missing tokens.
3. Verify JWT.
4. Reject expired tokens.
5. Reject malformed tokens.
6. Fetch the current user.
7. Reject suspended or deactivated users.
8. Attach the authenticated user to the request

Expected statuses:

1. Missing token -> 401
2. Expired token -> 401
3. Invalid token -> 401
4. Inactive account -> 403

I will be using consistent error responses from the existing error hierachy.

----------- Step 2.15: Role-Based Middleware -----------
I'll implement:
restrictTo()

Example:
restrictTo("ORGANIZER", "ADMIN")

Important distinction
Authentication answers:
Who is making this request?

RBAC answers:
Is ths user's role permitted to perform this operation?

Ownership answers:
Does this user have authority over this particulat resource?

I distinguished authentication and authorization as separate controls and intend to enforce access permissions explicitly.

Example
An Orgainizer may be permitted to update events generally, but that doesn't mean they can update another Orgainizer's event. This will be enforced in Phase 3

----------- Step 2.16: Auth Endpoints -----------

POST /eventticket/v1/auth/register
POST /eventticket/v1/auth/me

Expected behavior
Register:
201 created

Login:
200 Ok

Get Current User:
200 OK

Protected Using:
protectedRoute

----------- Step 2.17: User Management Endpoints -----------
For Phase 2, I'd implement:

GET /eventticket/v1/users/me
PATCH /eventticket/v1/users/me
PATCH /eventticket/v1/users/me/password

And reserve these for ADMIN:
GET /eventticket/v1/users
GET /eventticket/v1/users/:id
PATCH /eventticket/v1/users/:id/status

For now, I will keep account deletion out of scope until I fully define how deleted users affect purchased tickets, payments, and reservation history. User deletion is not a trivial CRUD operation in a payment system.

---- Part C: SECURITY DOCUMENTATION & TESTING

----------- Step 2.18: Authentication Error Scenarios -----------
Docs/
Cases:

SCENARIOS | EXPECTED HTTP STATUS
................................
Valid registration | 201
Duplicate email | 409
Invalid email | 400
Weak Password | 400
Invalid login credentials | 401
Missing JWT | 401
Expired JWT | 401
Suspended account | 403
Customer accesses Organizer route | 403
Organizer accesses Admin route | 403
User not found | 404

These will become automated test cases.

----------- Step 2.19: Automated Integration Tests -----------

Create:
tests/integration/auth.test.ts
tests/integration/users.test.ts

Registration
✅ Customer registration
✅ Organizer registration
❌ Admin registration
❌ Duplicate email
❌ Invalid payload

Login
✅ Correct credentials
❌ Wrong password
❌ Unknown email
❌ Suspended account

JWT
✅ Valid token
❌ Missing token
❌ Invalid token
❌ Expired token

RBAC
✅ Organizer accesses authorized route
❌ Customer accesses Organizer route
❌ Organizer accesses Admin route

Users
✅ Retrieve own account
✅ Update account
✅ Change password
❌ Access another user's protected information

One additional requirement:
Introducing an isolated test database. Tests should never depend on or modify production data.

----------- Step 2.20: OpenAPI Documentation -----------

Register reusable schemas:

RegisterInput
LoginInput
AuthUserResponse
AuthSuccessResponse
UpdateUserInput
UserResponse
ErrorResponse

Document:
Authentication
Users

I'll also register the JWT Bearer security schema and apply it to protected endpoints.

---- Part D: DATABASE DESIGN DECISIONS

----------- Step 2.20: Automated Integration Tests -----------

Before finishing Phase 2, there are several important choices to document.

1. Database constraints
   Examples:

- email String @unique

For event seats:

- @@unique([eventId, seatId])

For tickets, define the uniqueness policy for seat ownership

For reservations, explicitly decide how active and historical reservations coexist.

Prisma models support one-to-many relations through relation fields and foreign keys, which we'll use to connect these entities.

2. Database indexes

Consider indexes for future access patterns:

1. Event by organizer
2. Events by venue
3. Event seats by event
4. Reservation by user
5. Reservation by expiration
6. Payment by reservation
7. Tickets by owner

Document why each index exists.

3. Deletion policies

Answer:
. What happens when an Organizer is deactivated?

. Can a Venue with historucal events be deleted?

. Can a purchased Ticket be deleted?

. Can a Payment record be deleted?

. What happens when a customer requests account deletion
Instead of deleting the account, we can just set the isActive property of the User to false and restrict every previleges that comes with having an account on the platform. This way we are preserving data for future analytics...

In general, It will be better to preserve financial and booking history through appropriate business policies rather than indiscriminately cascading deletions

4. Migration Lifecycle
   Create the initial full relational migration.

Commit:

1. prisma/schema.prisma
2. prisma/migrations/

Prisma documents migrate deploy for applying pending migrations in staging, testing, and production environments

## Phase 3: Venue & Event Management

----------- Step 1: Venue Management Module -----------

Module: src/modules/venues/

Features:
Organizers should be able to:

1. Create venues
2. Update venue informations
3. Retrieve their venues
4. View venue details
5. Configure venue capacity
6. Manage venue sections
7. Prevent unauthorized modifications

Venue business rules:
-- An organizer can own multiple venues
-- Only the venue owner or an administrator can modify it
-- Venue names do not need to be globally unique
-- Venues with associated events cannot be deleted indiscriminately
--Venue capacity must reflect its actual seating configuration

Suggested endpoints

## POST /eventticket/v1/venues

## GET /eventticket/v1/venues

## GET /eventticket/v1/venues/:id

## GET /eventticket/v1/venues/me

## PATCH /eventticket/v1/venues/:id

## DELETE /eventticket/v1/venues/:id

----------- Step 2: Venue Sections -----------

Module: src/modules/venues

A venue can contain different seating sections
Example:
Venue: Eke Convention Center

Sections:
VIP
REGULAR
PREMIUM

Features:
-- Create venue sections
-- Update section information
-- Retrieve sections belonging to a venue
-- Prevent duplicate section names within the same venue
-- Enforce venue ownership

Suggested endpoints

## POST /eventticket/v1/venues/:venueId/sections

## GET /eventticket/v1/venues/:venueId/sections

## PATCH /eventticket/v1/venues/:venueId/sections/:sectionId

----------- Step 3: Physical Seat Configuration -----------

Although event-specific seat availability belongs to Phase 4, physical seat creation belongs here because it is part of configuring a venue.

Example:
VIP
├── Row A
│ ├── Seat 1
│ ├── Seat 2
│ └── Seat 3
└── Row B
├── Seat 1
└── Seat 2

Business rules:

1. Every seat belongs to a venue section
2. Seat identifiers must be unique within their section
3. Seat configuration must respect venue capacity
4. Existing ticketing records must not be invalidated by layout changes
5. Seat creation must be restricted to authorized organizers

Suggested endpoints:

## POST /eventticket/v1/venues/:venueId/sections/:sectionId/seats

## GET /eventticket/v1/venues/:venueId/seats

We can introduce bulk seat creation to avoid manually creating hundreds of seats.

----------- Step 4: Event Management -----------

Module: src/modules/events/

Organizers should be able to:

1. Create events
2. Update event details
3. Assign venues
4. Publish events
5. Cancel events
6. View their events
7. Browse public events

Event lifecycle:

DRAFT -> PUBLISHED -> OPEN_FOR_SALES -> COMPLETED

with cancellation supported where business rules permit.
Note: Phase 3 decision:
SOLD_OUT should be derived from inventory availability rather than treated as a permanent lifecycle state.

----------- Step 5: Event Ownership & Authorization -----------

This is one of the most important parts of Phase 3.
Imagine:
Organizer A creates Event X
Organizer B attempts to update Event X

The request must fail/

Authorization rules
Action | Customer | Organizer | Admin
Browse events | ✅ | ✅ | ✅
Create event | ❌ | ✅ | ✅
Update own event | ❌ | ✅ | ✅
Update another organizer's event | ❌ | ❌ | ✅
Publish own event | ❌ | ✅ | ✅
Cancel own event | ❌ | ✅ | ✅

Ownership will be enforced in the service layer, not siply relying on RBAC middleware

----------- Step 6: Event Scheduling Rules -----------

Before publishing, validate:
-- Event start date is valid
-- Event end date is after the start date
-- Venue exists
-- Venue configuration is complete
-- Organizer has permission to use the venue
-- Event does not violate scheduling restrictions

Important design decision:
For v1, I recommend preventing overlapping events at the same venue

Example:
Event A:
10:00 AM - 2:00 PM

Event B:
1:00 PM - 4:00 PM

Both use the same venue
The system should reject the second booking.

Concurrent event creation will eventually need to be considered not just sequential overlap checks

----------- Step 7: Event Publication -----------

Publishing an event should be a controlled operation

Draft event: DRAFT

An organizer can edit its details

Publication requirements
Before publication:
-- Venue exists
-- Venue belongs to an authorized organizer
-- Event dates are valid
-- Venue has configured seats
-- Event has required information

Suggested endpoints:

## PATCH /eventticket/v1/events/:id/publish

## PATCH /eventticket/v1/events/:id/cancel

It'll be best to keep publication separate from ordinary event updates.

----------- Step 8: Public Event Discovery -----------

Customers need to discover available events.

Features:
-- Pagination
-- Search by title
-- Filter by location
-- Filter by date
-- Filter by status
-- Sort by upcoming date

Suggested endpoints

## GET /eventticket/v1/events

## GET /eventticket/v1/events/:id

## GET /eventticket/v1/events/:slug/:slug

For v1, I'd keep search database-backed

Redis caching can be introduced later when there is stable access patterns worth optimizing

----------- Step 9: Architecture -----------

Maintaining the existing pattern:
Routes
↓
Zod DTO Validation
↓
Controllers
↓
Services
↓
Repositories
↓
Prisma
↓
PostgreSQL

Most likely structure:
src/modules/
├── venues/
│ ├── controllers/
│ ├── services/
│ ├── repository/
│ ├── dto/
│ ├── routes/
│ └── docs/
│
└── events/
├── controllers/
├── services/
├── repository/
├── dto/
├── routes/
└── docs/

----------- Step 10: Integration Testing -----------

Bearing the decipline established in phase 1.

Venue tests:
-- Organizer creates a venue
-- Customer cannot create a venue
-- Organizer cannot modify another organizer's venue
-- Duplicate section names are rejected
-- Venue sections can be retrieved
-- Physical seats are created correctly
-- Duplicate seats identifiers are rejected

Event tests:
-- Organizer creates an event
-- Customer cannot create an event
-- Organizer cannot update another organizer's event
-- Event cannot be published without required configuration
-- Event publication succeeds when requirements are met
-- Invalid event dates are rejected
-- Overlapping venue bookings are rejected
-- Public event filtering works
-- Event cancellation follows lifecycle rules

Important
Because Phase 3 introduces venue scheduling, concurrency tests for overlapping bookings will eventually be added. Thereby paving the way for Phase 6's more advanced reservation concurrency testing.

----------- Step 11: OpenAPI Documentation -----------

Register: Venue VenueSection Seat Event

Document:
-- Request schemas
-- Response schemas
-- Authentication requirements
-- Organizer ownership rules
-- Validation errors
-- Conflict responses
-- Pagination parameters

The centralized OpenAPI registry will continue to be used

----------- Step 12: Phase 3 Acceptance Criteria -----------

For approval, Phase 3 is required to:
✅ Venue CRUD implemented
✅ Venue ownership enforced
✅ Venue section implemented
✅ Physical seat configuration implemented
✅ Event CRUD implemented
✅ Event publication implemented
✅ Event cancellation implemented
✅ Event scheduling validation implemented
✅ Public event discovery implemented
✅ OpenAPI documentation updated
✅ Integration tests passing
✅ GitHub Actions CI passing

🏁 Git Milestone Strategy

We'll use two development checkpoints.

Checkpoint A: Venues & Seating Configuration

Commit:

git commit -m "feat(venues): implement venue management, sections and physical seating configuration"

Push to:

dev

Do not merge yet.

Checkpoint B: Events & Publication

Commit:

git commit -m "feat(events): implement event management, publication and scheduling validation"

Push to:

dev

After integration tests and CI pass:

Merge: dev → main

Release: v0.4.0

Release title:

Venue & Event Management
🚀 LinkedIn Opportunities

I'll flag two potential posts during this phase.

Opportunity 1: Venue Ownership

Topic: Why RBAC Alone Isn't Enough for Multi-Organizer Platforms

This would demonstrate the distinction between:

Role authorization
Resource ownership
Business-level permissions

Opportunity 2: Event Scheduling

Topic: Preventing Overlapping Venue Bookings in a Multi-Organizer Event Platform

This is especially valuable because it introduces concurrency and scheduling problems before the actual seat-reservation engine.

I'd prioritize the second post once the scheduling rules are implemented and tested.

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
