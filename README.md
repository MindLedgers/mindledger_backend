# 🧠 MindLedger Backend

[![CI](https://github.com/mindledger/backend/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/mindledger/backend/actions/workflows/ci.yml)
[![Coverage](https://img.shields.io/badge/coverage-70%25%20threshold-brightgreen)](#-ci--testing)
[![Branch Protection](https://img.shields.io/badge/branch%20protection-enabled-blue)](#-branch-protection)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)](CONTRIBUTING.md)

> Replace `mindledger/backend` in the badge URLs above with your actual `org/repo` slug once the repository is on GitHub.

**MindLedger** is a decentralized platform built to enable technocrats to **share, analyze, and monetize knowledge, skills, and ideas**. This repository contains the **backend API** built with **NestJS**, **TypeORM**, and **PostgreSQL**, serving as the core of the MindLedger ecosystem.

---

## ✨ What's New

- **Global exception filter** — every error, including TypeORM constraint violations, now returns a consistent JSON envelope with `success`, `statusCode`, `error`, `message`, `path`, `timestamp`, and optional `requestId`.
- **Response transform interceptor** — all successful responses are wrapped in a uniform envelope (`success`, `statusCode`, `data`, `timestamp`). Attach `@SetMetadata('skipResponseTransform', true)` to opt out for file-download or SSE routes.
- **Auth hardened** — `AuthModule` now uses `ConfigService.getOrThrow('JWT_SECRET')` so the app fails fast at boot if the secret is missing instead of silently using an insecure default.
- **SlackService improved** — uses `ConfigService`, structured logging via `Logger`, 5-second request timeout, and graceful no-op when the webhook URL is absent.
- **AppController enriched** — the root `/` endpoint returns version, environment, and uptime alongside the status message.
- **AppModule cleaned** — duplicate module imports removed, `EventEmitterModule` added globally, all module registrations documented by domain.
- **Feature flags** — every optional module is gated by its `ENABLE_*` env flag so unused modules never load.

---

## 🗺️ Project Structure

```
src/
├── auth/                 # JWT strategy, guards, roles & permissions
├── users/                # User entity, activity timeline
├── courses/              # Course CRUD, review workflow, bulk operations
├── payments/             # Invoices, payment methods, payouts, reporting
├── notifications/        # Multi-channel delivery (email/push/in-app/SMS)
├── messaging/            # Real-time chat via WebSockets
├── search/               # Elasticsearch full-text search
├── analytics/            # Event tracking, SDK, Segment integration
├── gamification/         # Points, badges, leaderboards, tiers
├── achievements/         # User achievement engine
├── recommendations/      # Collaborative & content-based filtering
├── forum/                # Community discussion boards
├── dashboard/            # Reporting dashboards
├── email-marketing/      # Campaigns, templates, automation, A/B
├── moderation/           # Content moderation queue
├── caching/              # Redis caching strategies & warming
├── session/              # Redis-backed session management
├── rate-limiting/        # Per-route quota guards
├── health/               # Health checks (DB, Redis, Elasticsearch)
├── monitoring/           # Cost tracking, capacity planning, alerting
├── observability/        # OpenTelemetry tracing & Prometheus metrics
├── security/             # Fraud detection, request signing, secrets
├── sharding/             # Horizontal DB sharding & rebalancing
├── tenancy/              # Multi-tenant isolation
├── audit-log/            # Immutable audit trail
├── incident-management/  # Incident lifecycle management
├── common/
│   ├── filters/          # GlobalExceptionFilter ← NEW
│   ├── interceptors/     # ResponseTransformInterceptor ← NEW
│   ├── decorators/       # @Roles, @Permissions, @SkipQuota, etc.
│   ├── guards/           # Auth, roles, permissions guards
│   ├── exceptions/       # Typed HttpExceptions
│   ├── services/         # Graceful shutdown, request tracking
│   └── utils/            # Correlation ID, masking, pagination
└── main.ts               # Bootstrap: security, versioning, Swagger
```

---

## ⚙️ Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| Framework | NestJS | Modular Node.js application framework |
| Language | TypeScript | Type-safe JavaScript |
| Database | PostgreSQL + TypeORM | Primary data store with read replicas & sharding |
| Caching | Redis + IORedis | Sessions, caching, BullMQ queues |
| Auth | JWT + Passport | Bearer-token authentication |
| Search | Elasticsearch | Full-text & autocomplete search |
| GraphQL | Apollo Server | Optional GraphQL layer |
| Real-time | Socket.io | WebSocket connections & collaboration |
| Queues | BullMQ | Background job processing |
| File storage | AWS S3 + Cloudinary | Media storage & CDN |
| Email | SendGrid + Nodemailer | Transactional & marketing email |
| Payments | Stripe | Payment processing |
| Observability | OpenTelemetry + Prometheus | Metrics, tracing |
| Testing | Jest + Supertest | Unit and E2E tests |
| Docs | Swagger | Auto-generated API documentation |
| Security | Helmet + bcrypt | Headers hardening & password hashing |
| Containerisation | Docker + Kubernetes | OCI images & Helm chart |
| IaC | Terraform | AWS infrastructure |

---

## 🔐 Security

### Password hashing

Configurable via `BCRYPT_ROUNDS` environment variable.

| Environment | Recommended Rounds | Hash Time |
|---|---|---|
| Development | 8–10 | 50–100 ms |
| Staging | 10–12 | 100–300 ms |
| Production | 12–14 | 300–1 000 ms |

### API error envelope

Every error response — validation failures, business exceptions, unexpected crashes — is normalised to:

```json
{
  "success": false,
  "statusCode": 404,
  "error": "Not Found",
  "message": "Course with id 'abc' was not found",
  "path": "/api/v1/courses/abc",
  "timestamp": "2026-01-01T12:00:00.000Z",
  "requestId": "x-corr-123"
}
```

### Successful response envelope

```json
{
  "success": true,
  "statusCode": 200,
  "data": { ... },
  "timestamp": "2026-01-01T12:00:00.000Z",
  "requestId": "x-corr-123"
}
```

---

## 🔀 API Versioning

MindLedger uses header-based versioning.

- Send `X-API-Version: 1` with every versioned request.
- Health checks, metrics, and payment webhooks are version-neutral.

```bash
curl -H "X-API-Version: 1" http://localhost:3000/users
```

---

## 🗄️ Database

### Read replicas

```env
DATABASE_REPLICA_URLS=postgres://mindledger_ro:secret@replica-1.db:5432/mindledger,postgres://mindledger_ro:secret@replica-2.db:5432/mindledger
```

Or host-based:

```env
DATABASE_REPLICA_HOSTS=replica-1.db,replica-2.db
DATABASE_REPLICA_PORTS=5432,5432
DATABASE_REPLICA_USER=mindledger_ro
DATABASE_REPLICA_PASSWORD=secret
DATABASE_REPLICA_NAME=mindledger
```

### Connection pool tuning

| Env var | Default | Purpose |
|---|---|---|
| `DATABASE_POOL_MAX` | `30` | Max connections per worker |
| `DATABASE_POOL_MIN` | `5` | Min idle connections |
| `DATABASE_POOL_ACQUIRE_TIMEOUT_MS` | `10000` | Timeout waiting for a connection |
| `DATABASE_POOL_IDLE_TIMEOUT_MS` | `30000` | Idle connection reap time |

Sizing rule: `DATABASE_POOL_MAX × app_instances × cluster_workers ≤ postgres_max_connections − 30`

### Sharding

Set `SHARD_COUNT=0` (default) for single-shard mode. Set `SHARD_COUNT>0` and configure `SHARD_N_*` variables to enable horizontal sharding.

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Redis 6+
- Docker (recommended)

### Quick start

```bash
# 1. Clone
git clone https://github.com/mindledger/backend.git
cd mindledger_backend

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env — at minimum set DATABASE_*, REDIS_*, JWT_SECRET

# 4. Start infrastructure
docker-compose up -d postgres redis

# 5. Run migrations
npm run typeorm migration:run

# 6. Start dev server
npm run start:dev
```

| Endpoint | URL |
|---|---|
| REST API | http://localhost:3000 |
| Swagger docs | http://localhost:3000/api/docs |
| Health check | http://localhost:3000/health |
| Prometheus metrics | http://localhost:3000/metrics |

### Docker (full stack)

```bash
docker-compose up -d
docker-compose logs -f
```

---

## 🔁 CI / Testing

Every PR and push to `main`/`develop` runs the full pipeline.

| Stage | Tool | Fails on |
|---|---|---|
| Install | `npm ci` | Dependency error |
| Lint | ESLint | Any warning (`--max-warnings 0`) |
| Format | Prettier | Any unformatted file |
| Type check | `tsc --noEmit` | TypeScript error |
| Build | NestJS CLI | Compilation failure |
| Unit tests | Jest + ts-jest | Failure or coverage < 70 % |
| E2E tests | Jest + Supertest | Failure (real Postgres + Redis) |

Coverage thresholds (statements, branches, functions, lines): **70 %**

```bash
npm run test:ci        # unit tests + coverage
npm run test:e2e       # E2E (requires DB + Redis)
npm run lint:ci        # strict lint
npm run format:check   # format check only
npm run typecheck      # TypeScript only
```

---

## 🔒 Branch Protection

Both `main` and `develop` are protected — direct pushes disabled for everyone including admins.

| Rule | `main` | `develop` |
|---|---|---|
| Required PR approvals | 2 (incl. code owner) | 1 |
| Stale review dismissal | ✅ | ✅ |
| Required status check | `CI Passed` | `CI Passed` |
| Squash merge only | ✅ | ✅ |
| Force push | ❌ | ❌ |

---

## ⚡ Feature Flags

All optional modules are gated by `ENABLE_*` environment variables. Setting one to `false` completely prevents that module from loading, reducing memory and startup time.

| Flag | Default | Module |
|---|---|---|
| `ENABLE_AUTH` | `true` | AuthModule |
| `ENABLE_PAYMENTS` | `true` | Payments (invoices, methods, payouts) |
| `ENABLE_NOTIFICATIONS` | `true` | NotificationsModule |
| `ENABLE_SEARCH` | `true` | SearchModule (Elasticsearch) |
| `ENABLE_CACHING` | `true` | CachingModule (Redis) |
| `ENABLE_RATE_LIMITING` | `true` | RateLimitingModule |
| `ENABLE_GAMIFICATION` | `true` | GamificationModule + AchievementsModule |
| `ENABLE_EMAIL_MARKETING` | `true` | EmailModule |
| `ENABLE_MODERATION` | `true` | ModerationModule |
| `ENABLE_GRAPHQL` | `false` | GraphQL layer (not yet GA) |
| `ENABLE_AB_TESTING` | `false` | ABTestingModule (not yet GA) |

See `.env.example` for the full list.

---

## 🤝 Contributing

1. Fork the repository and clone locally
2. Set up environment using `.env.example`
3. Create a feature branch from `develop`
4. Make changes following the coding standards
5. Run `npm run test:ci` and `npm run lint:ci`
6. Submit a pull request with a clear description

Use **conventional commits**: `feat:`, `fix:`, `docs:`, `chore:`, etc.

---

## 📄 License

MIT © 2025 MindLedger DAO
