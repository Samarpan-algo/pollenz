# Pollenz

[![CI](https://github.com/Samarpan-algo/pollenz/actions/workflows/ci.yml/badge.svg)](https://github.com/Samarpan-algo/pollenz/actions/workflows/ci.yml)

**Live demo:** https://pollenz.vercel.app ([API docs](https://pollenz-api.onrender.com/swagger-ui.html))

> The backend runs on Render's free plan and sleeps after 15 minutes without traffic, so the first
> request after a pause can take about a minute.

Quick-commerce apps such as Blinkit, Instamart and Zepto charge delivery and handling fees on small
orders and set a minimum order value for free delivery. Students in the same hostel often order
small amounts separately and pay the fees several times. Pollenz lets one person (the host) open a
pool for a platform, lets others in the same community add their items to it, and splits the final
bill between everyone.

Pollenz does not integrate with any quick-commerce API or payment gateway. The host places the real
order by hand in the delivery app. Pollenz handles discovery, item collection, the bill split and
payment tracking, and members pay the host through UPI links that the app builds for them.

Full API and behaviour contract: [docs/SPEC.md](docs/SPEC.md).

## Features

- Registration and login with JWT; optional UPI id on the profile.
- Communities (a hostel or society) joined with an 8-character invite code.
- Pools per community with a platform, title, target amount, closing time and pickup spot.
- Members add, edit and remove their own items with estimated prices while the pool is open.
- Pool lifecycle: open, locked, ordered, delivered, settled, plus cancelled and expired.
  A scheduled job locks or expires pools whose closing time has passed.
- Bill split after the host enters final item prices and the shared fees.
- Payment tracking: members get a `upi://pay` link for the host; the host marks each member as paid;
  the pool settles automatically once everyone has paid.
- Live updates and a per-pool chat over STOMP/WebSocket.
- OpenAPI documentation with Swagger UI.

## Tech stack

| Layer | Choice |
| --- | --- |
| Backend | Java 21, Spring Boot 4.1.2, Spring Web MVC, Bean Validation |
| Persistence | PostgreSQL (Supabase in production, 17 locally), Spring Data JPA (Hibernate), Flyway |
| Security | Spring Security, stateless JWT (HS256, jjwt 0.13), BCrypt |
| Realtime | Spring WebSocket with STOMP |
| API docs | springdoc-openapi 3.2 (Swagger UI) |
| Backend tests | JUnit Jupiter, Mockito, Spring Boot Test, Testcontainers (PostgreSQL) |
| Frontend | React 19, Vite, Tailwind CSS 4, React Router, `@stomp/stompjs` |
| Frontend tests and lint | Vitest, oxlint |
| CI | GitHub Actions |
| Hosting (free tiers) | Render (API, Docker), Supabase (PostgreSQL), Vercel (frontend) |

## Architecture

```mermaid
flowchart LR
    Browser["Browser<br/>React SPA"]
    subgraph API["Spring Boot (backend)"]
        Rest["REST controllers<br/>/api/**"]
        Stomp["STOMP endpoint<br/>/ws"]
        Services["Services<br/>(rules, transactions)"]
        Jobs["Scheduled expiry job"]
    end
    DB[("PostgreSQL")]

    Browser -- "HTTPS + JWT" --> Rest
    Browser <-- "WebSocket + STOMP<br/>JWT on CONNECT" --> Stomp
    Rest --> Services
    Stomp --> Services
    Jobs --> Services
    Services --> DB
    Services -. "events after commit" .-> Stomp
```

The backend is organised by feature, not by layer. Under `backend/src/main/java/com/pollenz/`:

- `auth`, `user`, `community`, `pool`, `chat`: each holds its own controller, service, repository,
  entity and DTOs (Java records).
- `common`: the shared error type and the `@RestControllerAdvice` that produces one JSON error shape.
- `config`: security, WebSocket, OpenAPI, clock and scheduling configuration.

Inside each feature package the classes still form the usual layers, so a request can be traced
from top to bottom:

| Layer | Responsibility | Example (pools) |
| --- | --- | --- |
| Controller | HTTP mapping, `@Valid` on the body, reads the user id from the JWT | `PoolController` |
| Service | Business rules, authorization checks, `@Transactional` boundaries | `PoolService`, `BillSplit` |
| Repository | Spring Data JPA interfaces and JPQL queries | `PoolRepository`, `PoolItemRepository` |
| Entity | JPA-mapped tables; state changes go through methods such as `Pool.apply` | `Pool`, `PoolMember`, `PoolItem` |
| DTO | Request and response records; entities are never returned | `CreatePoolRequest`, `PoolDetailResponse` |
| Configuration | Security, JWT filter, WebSocket, clock, scheduling | `config/SecurityConfig`, `config/WebSocketConfig` |
| Errors | `ApiException` plus one `@RestControllerAdvice` | `common/GlobalExceptionHandler` |

Controllers are thin and the rules live in services. Entities refer to each other by id (for example
`PoolMember.poolId`) rather than through JPA associations; the foreign keys are in the schema. This
keeps every query explicit and avoids lazy-loading surprises. Schema changes live in
`backend/src/main/resources/db/migration`.

Request flow for "add an item": `PoolController.addItem` validates the body and passes the user id
to `PoolService.addItem`, which locks the pool row (`PoolRepository.findByIdForUpdate`), checks
community membership, pool membership and that the pool is still open, saves a `PoolItem`, and
publishes an event that is sent to the pool's STOMP topic after the transaction commits.

Pool lifecycle (see the SPEC for the full rules):

```mermaid
stateDiagram-v2
    [*] --> OPEN
    OPEN --> LOCKED: host locks
    OPEN --> LOCKED: closes_at passed, 2+ members
    OPEN --> EXPIRED: closes_at passed, fewer than 2 members
    OPEN --> CANCELLED: host cancels
    LOCKED --> CANCELLED: host cancels
    LOCKED --> ORDERED: host submits final prices and fees
    ORDERED --> DELIVERED: host marks delivered
    ORDERED --> SETTLED: all members paid
    DELIVERED --> SETTLED: all members paid
```

## Engineering notes

**Concurrency on pool writes.** Every write to a pool, its members or its items first loads the pool
with `SELECT ... FOR UPDATE` (`PESSIMISTIC_WRITE` in `PoolRepository`), then checks status and
ownership, so writes to one pool are serialized. Two backstops remain: the unique constraint on
`(pool_id, user_id)` and a `@Version` column on the pool, which turns a lost update into a 409
`CONCURRENT_UPDATE`. `PoolConcurrencyIntegrationTest` exercises this with parallel requests.

**Money is integer paise.** Amounts are `long` paise in the API, Java and the database; there is no
floating point. The bill split (`BillSplit`) gives each member their item total plus
`fees / memberCount` (integer division) and adds the remainder paise to the host. The sum of all
shares therefore equals the sum of final item totals plus fees exactly. The code checks that
invariant and uses `Math.addExact`, so an overflow fails loudly instead of wrapping.

**Events after commit.** Services publish a domain event, and a `@TransactionalEventListener` on
`AFTER_COMMIT` turns it into a STOMP message. Clients never hear about a change that is later rolled
back. Events carry only ids and status; clients refetch pool detail over REST, and the host's UPI id
is never sent through the socket.

**Auth on HTTP and STOMP.** A filter validates the JWT on REST requests. For WebSocket, the STOMP
`CONNECT` frame must carry `Authorization: Bearer <jwt>`, and an interceptor then authorises each
`SUBSCRIBE` and `SEND` against pool membership, so only members of a pool can read or post to its
topic. A rejected frame gets an ERROR frame and the connection closes. The handshake origin is
restricted to the configured `CORS_ORIGIN`.

**Schema under version control.** Flyway owns the schema (`V1__init.sql`,
`V2__pool_checks_and_expiry_index.sql`, `V3__supabase_rls_money_checks_and_indexes.sql`) and
Hibernate runs with `ddl-auto: validate`, so a mismatch between entities and migrations stops the
app at startup instead of drifting. Money columns have non-negative CHECK constraints in the
database as well as validation in the API.

**Row level security for Supabase.** Supabase exposes every table in the `public` schema through its
auto-generated Data API, reachable with the project's public anon key. V3 enables row level security
on every table with no policies, which denies that API all access, and `afterMigrate.sql` does the
same for Flyway's history table. The backend connects as the owner of the tables, and RLS does not
apply to the owner, so the application is unaffected. `SchemaIntegrationTest` checks that no table
is left without RLS.

**No secrets in the repository.** `application.yml` has no default for `DB_URL`, `DB_USER`,
`DB_PASSWORD` or `JWT_SECRET`, so a deployment that forgets one fails at startup instead of running
with a known key. Local defaults live only in the `dev` profile (`application-dev.yml`), which is
left out of the packaged jar, and tests use the `test` profile. On Supabase, `afterMigrate.sql` also
revokes every grant that the Data API roles (`anon`, `authenticated`) get by default, so those roles
are blocked twice: no privileges, and RLS with no policies.

**Login timing.** Login runs BCrypt even when the email is unknown, so a wrong email takes as long as
a wrong password and response times do not reveal which emails are registered.

**Two kinds of backend tests.** Unit tests (`AuthServiceTest`, `CommunityServiceTest`,
`PoolServiceTest`, `JwtServiceTest`, `BillSplitTest`) run in milliseconds with Mockito mocks in place
of repositories and check service rules such as "only the host can lock a pool". Integration tests
run the full application against PostgreSQL in Testcontainers, not H2, covering auth, communities,
pools, settlement, expiry, chat, the WebSocket flow and the schema itself. The concurrency tests fire
simultaneous requests at one pool. The frontend has unit tests for money formatting and WebSocket
URL building.

## API overview

All routes are under `/api` and need `Authorization: Bearer <jwt>` except register and login.
Errors use `{ "status", "error", "message" }`.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/auth/register` | Create an account, returns token and user |
| POST | `/auth/login` | Log in, returns token and user |
| GET | `/users/me` | Current user |
| PATCH | `/users/me` | Update name or UPI id |
| POST | `/communities` | Create a community (creator becomes admin) |
| POST | `/communities/join` | Join with an invite code |
| GET | `/communities` | Communities I belong to |
| GET | `/communities/{id}` | Community detail with members |
| POST | `/communities/{id}/pools` | Open a pool |
| GET | `/communities/{id}/pools?status=` | List pools |
| GET | `/pools/{id}` | Pool detail: members, items, shares |
| POST | `/pools/{id}/join` | Join a pool |
| DELETE | `/pools/{id}/leave` | Leave a pool |
| POST | `/pools/{id}/items` | Add an item |
| PUT | `/pools/{id}/items/{itemId}` | Edit an item |
| DELETE | `/pools/{id}/items/{itemId}` | Remove an item |
| POST | `/pools/{id}/lock` | Host locks the pool |
| POST | `/pools/{id}/cancel` | Host cancels the pool |
| POST | `/pools/{id}/order` | Host submits final prices and fees; shares are computed |
| POST | `/pools/{id}/deliver` | Host marks the order delivered |
| POST | `/pools/{id}/members/{memberId}/paid` | Host marks a member as paid |
| GET | `/pools/{id}/messages` | Chat history |

Realtime: STOMP at `/ws`; subscribe to `/topic/pools/{id}`, send chat to `/app/pools/{id}/chat`.

Swagger UI is at `/swagger-ui.html` and the OpenAPI document at `/v3/api-docs`; for a local run,
http://localhost:8080/swagger-ui.html. Health check: `/actuator/health`.

## Running locally

Prerequisites: JDK 21, Node.js (current LTS) with npm, and Docker (for the local database and for
the backend integration tests). The Maven wrapper is included, so Maven does not need installing.

### Database setup

Local development uses PostgreSQL 17 from `docker-compose.yml`, published on host port **5433**
(database, user and password are all `pollenz`):

```text
docker compose up -d
```

You do not create tables by hand. Flyway runs the scripts in `backend/src/main/resources/db/migration`
on every start and applies the ones the database has not seen yet. To add a schema change, add a
new `V<n>__description.sql`; never edit a migration that has already run anywhere.

To develop against a Supabase database instead, set `DB_URL`, `DB_USER` and `DB_PASSWORD` as in
[Deployment](#deployment) before starting the backend.

### Backend

Starts on port 8080:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

```bash
cd backend
./mvnw spring-boot:run
```

`spring-boot:run` activates the `dev` profile (`application-dev.yml`), which points at the
docker-compose database and uses a development-only JWT secret. When running `PollenzApplication`
from an IDE, add the program argument `--spring.profiles.active=dev`. Without a profile the backend
expects every required environment variable and refuses to start if one is missing.

Alternatively, run `TestPollenzApplication` from `src/test/java`: it starts a throwaway PostgreSQL
container through Testcontainers, so docker-compose is not needed.

### Frontend

Starts on port 5173. The dev server proxies `/api` and `/ws` to port 8080, so no `.env` file is
needed locally:

```text
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173.

### Environment variables

Backend (see [`.env.example`](.env.example)):

| Variable | Required | Purpose |
| --- | --- | --- |
| `DB_URL` | yes | JDBC URL, for example `jdbc:postgresql://<host>:5432/postgres?sslmode=require` |
| `DB_USER` | yes | Database user |
| `DB_PASSWORD` | yes | Database password |
| `JWT_SECRET` | yes | HMAC key for signing tokens, at least 32 bytes (`openssl rand -base64 48`) |
| `CORS_ORIGIN` | no | Exact frontend origin, default `http://localhost:5173`; used for CORS and the WebSocket handshake |
| `DB_POOL_SIZE` | no | Maximum JDBC connections, default 10; use 5 on Supabase's free tier |
| `PORT` | no | HTTP port, default 8080; Render sets it |

"Required" means required outside the `dev` and `test` profiles.

Frontend (see [`frontend/.env.example`](frontend/.env.example)), read at build time:

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `/api` | REST base URL including `/api` |
| `VITE_WS_URL` | same host, `/ws` | STOMP WebSocket URL (`wss://` in production) |

### Tests and checks

The backend integration tests need Docker running, because Testcontainers starts PostgreSQL.

```powershell
cd backend; .\mvnw.cmd -B clean verify
cd ..\frontend; npm run lint; npm test; npm run build
```

```bash
(cd backend && ./mvnw -B clean verify)
(cd frontend && npm run lint && npm test && npm run build)
```

To run only the fast Mockito unit tests, which need no Docker:

```bash
cd backend
./mvnw -B test -Dtest='*ServiceTest,BillSplitTest'
```

## Deployment

Architecture: React on Vercel calls the Spring Boot API on Render over HTTPS and WebSocket, and the
API connects to PostgreSQL on Supabase. Do the steps in this order, because each one needs a value
from the one before.

1. **Supabase (database).**
   1. Create a project and save the database password you choose.
   2. Open **Connect** and pick the **Session pooler** connection. Render has no IPv6 egress and
      Supabase's direct host (`db.<ref>.supabase.co`) is IPv6-only, so the direct connection fails
      from Render. Do not use the transaction pooler (port 6543): Flyway takes a session-level
      advisory lock while migrating, and the JDBC driver uses prepared statements, and neither works
      through transaction pooling.
   3. Turn the session pooler details into the three variables. The URI Supabase shows looks like
      `postgresql://postgres.<ref>:[PASSWORD]@aws-0-<region>.pooler.supabase.com:5432/postgres`:
      - `DB_URL` = `jdbc:postgresql://aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require`
        (copy the host from your dashboard; it may start with `aws-1-`)
      - `DB_USER` = `postgres.<ref>`
      - `DB_PASSWORD` = the database password
   4. Do not create tables. Flyway creates the schema on the backend's first start, including row
      level security on every table.
2. **Render (API).** Create a Blueprint from this repo; it reads [`render.yaml`](render.yaml) and
   builds `backend/Dockerfile`. Enter `DB_URL`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET` (at least 32
   random bytes) and, for now, any placeholder for `CORS_ORIGIN`. `DB_POOL_SIZE` is preset to 5. The
   service listens on Render's `PORT` and is checked at `/actuator/health`; the first deploy is
   healthy once Flyway has migrated Supabase. The free plan sleeps when idle, so the first request
   after a pause takes a while.
3. **Vercel (frontend).** Import the repo with the root directory set to `frontend` (framework
   preset Vite). Set `VITE_API_URL` = `https://<service>.onrender.com/api` and `VITE_WS_URL` =
   `wss://<service>.onrender.com/ws`, then deploy. They are build-time variables, so redeploy after
   changing them. [`frontend/vercel.json`](frontend/vercel.json) rewrites all paths to `index.html`
   so client-side routes work on refresh.
4. **Close the loop.** Set `CORS_ORIGIN` on Render to the exact Vercel production origin, for example
   `https://pollenz.vercel.app` (no trailing slash, no path), and let Render redeploy. It is used for
   CORS and for the WebSocket handshake, so a mismatch breaks both API calls and live updates.
5. **Check.** `https://<service>.onrender.com/actuator/health` returns `{"status":"UP"}`; register
   in the deployed frontend, create a community and a pool, and open the pool in a second browser to
   see live updates.

Startup errors in the Render log and what they mean:

| Log line | Cause |
| --- | --- |
| `'url' must start with "jdbc"` | `DB_URL` is missing or in `postgresql://` form instead of `jdbc:postgresql://` |
| `Could not resolve placeholder 'JWT_SECRET'` | `JWT_SECRET` is not set |
| `JWT_SECRET must be at least 32 bytes for HS256` | `JWT_SECRET` is too short |
| Connection timeout or `Network is unreachable` | `DB_URL` uses Supabase's IPv6-only direct host; use the session pooler |
| CORS error in the browser console, or live updates never connect | `CORS_ORIGIN` does not match the Vercel origin exactly |

## Limitations and next steps

- Payments are tracked, not processed: the host marks members as paid by hand after checking their
  UPI app. There is no gateway and no verification.
- No integration with quick-commerce apps: prices are entered by the members and the host.
- No email, password reset, notifications outside the open page, or moderation tools.
- Chat history returns the latest 200 messages and is not paginated.
- The in-memory STOMP broker works for a single instance only; scaling out would need an external
  broker.
- `CORS_ORIGIN` takes one origin, so Vercel preview deployments (which get their own URLs) cannot call
  the production API.
- Possible next steps: refresh tokens, rate limiting on auth routes, push or email notifications,
  end-to-end browser tests in CI.
