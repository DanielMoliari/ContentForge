# External Integrations

**Analysis Date:** 2026-05-07

## APIs & External Services

**LLM Providers (OpenAI-compatible chat completions):**
- **Groq** (primary) - Llama 3.1 8B Instant (free tier, fast inference)
  - SDK/Client: `openai` npm package with custom baseURL
  - Config: `GROQ_API_KEY` env var, `GROQ_MODEL` env var (default: `llama-3.1-8b-instant`)
  - Implementation: `packages/api/src/services/llm/GroqProvider.ts` — extends `ILLMProvider` interface
  - Endpoint: `https://api.groq.com/openai/v1`
  - Auth: Bearer token in `Authorization` header via OpenAI SDK

- **Google Gemini** (fallback) - Gemini 2.5 Flash (free tier, OpenAI-compatible)
  - SDK/Client: `openai` npm package with custom baseURL
  - Config: `GEMINI_API_KEY` env var, `GEMINI_MODEL` env var (default: `gemini-2.5-flash`)
  - Implementation: `packages/api/src/services/llm/GeminiProvider.ts` — extends `ILLMProvider` interface
  - Endpoint: `https://generativelanguage.googleapis.com/v1beta/openai/` (note trailing slash)
  - Auth: Bearer token in `Authorization` header via OpenAI SDK
  - Failover: Triggered on 429 (rate limit) or 503 (unavailable) responses

**Content Extraction APIs (no auth required):**
- **YouTube Transcript API** (google-hosted, public)
  - Package: `youtube-transcript` npm package
  - Implementation: `packages/api/src/services/extraction/YouTubeExtractor.ts`
  - No API key needed, no rate limit enforcement per library
  - Extracts subtitle transcript from YouTube video IDs

- **Twitter/X oEmbed** (public)
  - Implementation: `packages/api/src/services/extraction/TwitterExtractor.ts`
  - Endpoint: `https://publish.twitter.com/oembed` (not shown in code, inferred from TwitterExtractor)
  - No API key, public JSON endpoint

- **Generic Web Content** (HTTP fetch + parsing)
  - Uses native Node.js `fetch()` with Mozilla Readability library
  - Implementation: `packages/api/src/services/extraction/ArticleExtractor.ts`
  - No external API, parses HTML locally via JSDOM + cheerio

## Data Storage

**Databases:**
- **PostgreSQL** (primary data store)
  - Connection: `DATABASE_URL` env var (expected: `postgresql://user:pass@host:port/db`)
  - ORM: Prisma 5.15.0 at `packages/api/prisma/schema.prisma`
  - Schema: User, Source, Transformation, Template, UsageLog tables with enums (Plan, SourceType, SourceStatus, TransformationFormat, Tone)
  - Migrations: `packages/api/prisma/migrations/` (Prisma manages)
  - Client: `@prisma/client` instantiated in `packages/api/src/lib/prisma.ts`

**Caching & Job Queue:**
- **Redis** (Pub/Sub + BullMQ job queue)
  - Connection: `REDIS_URL` env var (expected: `redis://host:port`)
  - Client: `ioredis` 5.4.1 at `packages/api/src/lib/redis.ts`
  - Job queues: BullMQ `extraction` and `transformation` queues at `packages/api/src/lib/queue.ts`
  - Pub/Sub channels: `source:status`, `transformation:status` for real-time progress updates
  - Workers: Extraction worker (concurrency 3), Transformation worker (concurrency 5)

**File Storage:**
- None configured (optional S3 vars in `.env.example` but not implemented)
- Extracted content stored in PostgreSQL (`Source.extractedContent` JSON field)
- Generated transformations stored in PostgreSQL (`Transformation.content` TEXT field)

## Authentication & Identity

**Auth Provider:**
- Custom JWT-based (no third-party auth provider)
  - Implementation: `packages/api/src/plugins/auth.ts` — Fastify JWT plugin
  - Secret: `JWT_SECRET` env var (required, minimum 32 chars recommended)
  - Expiration: `JWT_EXPIRES_IN` env var (e.g., `7d`)
  - Payload: `{ userId: string, email?: string }` (see `packages/api/src/types/index.ts`)

**Password Hashing:**
- Implementation: `packages/api/src/lib/crypto.ts` — Node.js built-in scrypt function (not bcrypt)
- Routes: POST `/api/auth/register`, POST `/api/auth/login`, GET `/api/auth/me` (protected)
- Token placement: Authorization header (`Bearer <token>`) or SSE query param (`?token=<token>`)

## Monitoring & Observability

**Error Tracking:**
- None detected (no Sentry, DataDog, Honeycomb, etc.)
- Error handler at `packages/api/src/server.ts` logs to Pino

**Logs:**
- **Pino** structured JSON logging at `packages/api/src/lib/logger.ts`
- Level: `debug` in development, `info` in production (configurable via `LOG_LEVEL` env)
- Transport: `pino-pretty` in dev (colorized console), JSON stdout in prod
- Child loggers used in workers, routes, services with contextual tags (worker, sourceId, jobId, etc.)

## CI/CD & Deployment

**Hosting:**
- Not specified (no Dockerfile, no `.github/workflows/`)
- Expected target: Node.js 20+ server (any cloud provider: Railway, Render, Heroku, AWS, etc.)
- Port: Configured via `PORT` env (default: `15192` from `.env.example`)

**CI Pipeline:**
- None detected (no `.github/workflows/`, `.gitlab-ci.yml`, `Jenkinsfile`, etc.)
- Manual deployment expected (push code, run `pnpm build`, `node dist/index.js`)

## Environment Configuration

**Required env vars (from `.env.example`):**

**LLM:**
- `GROQ_API_KEY` - Groq free tier API key (starts with `gsk_`)
- `GROQ_MODEL` - Model name (default: `llama-3.1-8b-instant`)
- `GEMINI_API_KEY` - Google Gemini API key (starts with `AIza`)
- `GEMINI_MODEL` - Model name (default: `gemini-2.5-flash`)
- `LLM_PRIMARY` - Primary provider (`groq` or `gemini`)
- `LLM_FALLBACK` - Fallback provider (`groq`, `gemini`, or `none`)

**Database & Cache:**
- `DATABASE_URL` - PostgreSQL connection string (e.g., `postgresql://user:pass@host:port/db`)
- `REDIS_URL` - Redis connection string (e.g., `redis://host:port`)

**Auth:**
- `JWT_SECRET` - Signing key for JWT tokens (min 32 chars)
- `JWT_EXPIRES_IN` - Token expiration duration (e.g., `7d`)

**App:**
- `NODE_ENV` - Environment (`development`, `production`, `test`)
- `PORT` - API server port (default: `15192`)
- `HOST` - Server bind address (default: `0.0.0.0`)
- `FRONTEND_URL` - CORS origin for SPA (e.g., `http://localhost:22451`)
- `LOG_LEVEL` - Pino log level (debug, info, warn, error)

**Optional (S3, not implemented):**
- `S3_BUCKET` - AWS S3 bucket name
- `S3_REGION` - AWS region
- `AWS_ACCESS_KEY_ID` - AWS credentials
- `AWS_SECRET_ACCESS_KEY` - AWS credentials

**Secrets location:**
- Local: `.env` file (git-ignored via `.gitignore`)
- Production: Environment variables injected by hosting platform

## Webhooks & Callbacks

**Incoming:**
- None detected (no webhook routes for external services)

**Outgoing:**
- None detected (no HTTP client calls to external services except LLM APIs and content extraction)

**Real-Time Updates (Server-Sent Events):**
- Endpoint: GET `/api/sse/source/:id?token=JWT` at `packages/api/src/routes/sse.ts`
- Authentication: JWT token in query string or Authorization header
- Channels: Subscribes to Redis `source:status` and `transformation:status` pub/sub channels
- Message format: JSON objects with sourceId/transformationId and status
- Use case: Frontend receives real-time progress updates during content extraction and generation (SSE connection, 2s TanStack Query polling fallback)

---

*Integration audit: 2026-05-07*
