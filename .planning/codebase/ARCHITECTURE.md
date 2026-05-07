# Architecture

**Analysis Date:** 2025-05-07

## Pattern Overview

**Overall:** Three-tier monorepo with async job queue pipeline, following a layered architecture pattern.

**Key Characteristics:**
- Monorepo structure using pnpm workspaces (`packages/web`, `packages/api`)
- Event-driven asynchronous processing via BullMQ job queues backed by Redis
- Adapter pattern for pluggable LLM providers (Groq primary, Gemini fallback)
- Factory pattern for content extraction by source type
- Real-time status updates via Server-Sent Events (SSE) with pub/sub fallback

## Layers

**Frontend (React/Vite):**
- Purpose: User-facing SPA for content source submission and results viewing
- Location: `packages/web/src/`
- Contains: React components, pages, custom hooks, state stores (Zustand), API client
- Depends on: TanStack Query (caching), React Router (navigation), Axios (HTTP), Zustand (UI state)
- Used by: Browser clients; proxies API requests via Vite proxy to backend

**API Server (Fastify):**
- Purpose: REST API server handling auth, source CRUD, transformation orchestration, real-time updates
- Location: `packages/api/src/routes/`, `packages/api/src/plugins/`
- Contains: Route handlers, auth middleware, request/response validation via Zod
- Depends on: Fastify framework, JWT auth, Prisma ORM, Redis, BullMQ
- Used by: Frontend via HTTP, workers via job queue

**Service Layer (Business Logic):**
- Purpose: Encapsulate domain-specific logic for extraction, analysis, and LLM generation
- Location: `packages/api/src/services/`
- Contains:
  - `extraction/`: Content extractors (YouTube, Article, Twitter, Text) with factory resolution
  - `analysis/`: ContentAnalyzer — structured JSON analysis via LLM
  - `llm/`: LLMService with provider abstraction (Groq/Gemini), PromptBuilder, fallback logic
- Depends on: External APIs (youtube-transcript, readability, twitter oEmbed, Groq, Gemini)
- Used by: Workers (extraction, transformation pipelines)

**Worker Layer (Async Jobs):**
- Purpose: Long-running extraction and content generation tasks outside HTTP request lifecycle
- Location: `packages/api/src/workers/`
- Contains:
  - `extractionWorker.ts`: Extraction → Analysis → enqueue transformations (concurrency: 3)
  - `transformationWorker.ts`: Generation via LLM, token tracking, result persistence (concurrency: 2)
- Depends on: BullMQ, Prisma, LLMService, RedisPublisher
- Used by: Triggered from routes via job queues

**Data Access Layer (Persistence):**
- Purpose: Database schema, migrations, ORM client
- Location: `packages/api/prisma/`
- Contains: Prisma schema (User, Source, Transformation, Template, UsageLog), migrations
- Depends on: PostgreSQL via Prisma migrations
- Used by: All API and worker code via `prisma` client singleton

**Infrastructure Layer (Cross-cutting):**
- Purpose: Shared utilities for logging, Redis, auth, crypto
- Location: `packages/api/src/lib/`
- Contains: Pino logger, Redis client, Prisma client, JWT helpers, crypto (scrypt), queue setup
- Used by: All layers (logging, data, messaging)

## Data Flow

**Transformation Pipeline:**

1. **User Submission** → Frontend posts to `POST /api/sources` with URL/text, tone, formats
2. **Source Creation** → API creates Source record (status=PENDING), spawns transformations (status=QUEUED)
3. **Extraction Job Enqueued** → Extraction job pushed to BullMQ `extraction` queue with sourceId
4. **Extraction Worker Picks Up** → Worker fetches Source, updates status to EXTRACTING, calls ExtractorFactory
5. **Content Extraction** → Factory resolves extractor by type (YouTube, Article, Twitter, Text)
6. **Analysis Phase** → ContentAnalyzer generates structured JSON (topics, tone, keywords)
7. **Saves Extracted + Analysis** → Source.extractedContent + Source.analysis persisted, status=ANALYZING→READY
8. **Transformation Jobs Enqueued** → Worker finds all QUEUED transformations for this source, adds to `transformation` queue
9. **SSE/Redis Pub/Sub** → publishStatusUpdate emits to Redis channel `source:status` (subscribers: browser SSE, polling fallback)
10. **Transformation Worker Picks Up** → Worker picks transformation job, marks status=PROCESSING, publishes update
11. **LLM Generation** → getLLMService().generate() with system prompt + user message
12. **Fallback Logic** → On 429/503 from Groq, LLMService.fallback tries Gemini
13. **Result Saved** → Transformation.content + tokensUsed stored, status=DONE, User.tokensUsed incremented
14. **Usage Logged** → UsageLog entry created with action, tokens, model, metadata
15. **Frontend Notified** → SSE event or TanStack Query poll (2s refetch) refreshes UI

**Real-time Updates (Hybrid SSE + Polling):**
- SSE `/api/sse/source/:id` with `?token=JWT` query param for auth
- Redis pub/sub subscribers to `source:status` and `transformation:status` channels
- Frontend fallback: TanStack Query refetchInterval=2000 if SSE unavailable
- Keep-alive pings every 30s to prevent connection drops

## Key Abstractions

**ILLMProvider Interface:**
- Purpose: Pluggable LLM backends
- Examples: `GroqProvider` (llama-3.1-8b-instant), `GeminiProvider` (gemini-1.5-flash)
- Pattern: Each implements `generate()`, `generateStream()`, `estimateTokens()`, `providerName` getter
- Location: `packages/api/src/services/llm/types.ts`, implementations in `GroqProvider.ts`, `GeminiProvider.ts`

**ExtractorFactory:**
- Purpose: Polymorphic content extraction by source type
- Pattern: Iterates list of extractors, calls `canHandle()` to find match
- Examples: `YouTubeExtractor` (youtube-transcript), `ArticleExtractor` (Readability), `TwitterExtractor` (oEmbed), `TextExtractor` (passthrough)
- Location: `packages/api/src/services/extraction/ExtractorFactory.ts`

**PromptBuilder:**
- Purpose: Hardcoded system + user prompt templates for 5 formats × 4 tones
- Pattern: `buildSystemPrompt(format, tone)` and `buildUserMessage(analysis, body, format, tone)`
- Location: `packages/api/src/services/llm/PromptBuilder.ts`

**JWT + Auth Plugin:**
- Purpose: Request-level auth decoration + pre-handler
- Pattern: `fastify.authenticate()` as pre-handler, verifies JWT in Authorization header or ?token query param
- Location: `packages/api/src/plugins/auth.ts`, used in routes with `{ preHandler: authenticate }`

**ContentAnalyzer:**
- Purpose: Structured LLM-based analysis of extracted content
- Pattern: Calls LLM with JSON schema, parses response into typed analysis object
- Location: `packages/api/src/services/analysis/ContentAnalyzer.ts`

## Entry Points

**Backend:**
- Location: `packages/api/src/index.ts`
- Triggers: `npm run dev` or `npm run build && npm start`
- Responsibilities: Loads .env via dotenv, calls buildServer(), listens on HOST:PORT

**Server Initialization:**
- Location: `packages/api/src/server.ts`
- Triggers: Called from index.ts via buildServer()
- Responsibilities: Registers Fastify plugins (Swagger, Helmet, CORS, Rate-limit, JWT), mounts route plugins, starts extraction + transformation workers

**Workers Start:**
- Location: `packages/api/src/server.ts` lines 73-76 (non-test environments)
- Triggers: Called at server startup via dynamic import
- Responsibilities: Spawn Worker instances listening to BullMQ queues

**Frontend Entry:**
- Location: `packages/web/src/main.tsx`
- Triggers: Vite dev server or built production bundle
- Responsibilities: Renders React root, initializes React Query + Router

**Frontend Router:**
- Location: `packages/web/src/App.tsx`
- Triggers: Browser navigation
- Responsibilities: Route guard (ProtectedRoute, PublicOnlyRoute), renders pages

## Error Handling

**Strategy:** Explicit error responses with fallback on LLM rate-limits.

**Patterns:**

- **HTTP Errors:** Fastify error handler catches exceptions, returns {error, statusCode} JSON
- **Validation Errors:** Zod parsing failures caught in route handlers, return 400 with error messages
- **Worker Errors:** Job failure logged, source/transformation status set to FAILED, errorMessage persisted
- **LLM Fallback:** LLMService.generate() tries primary (Groq), catches 429/503, falls back to Gemini
- **Extraction Errors:** ExtractorFactory throws ExtractionError with code (FETCH_FAILED, PARSE_FAILED, etc.)
- **Database Errors:** Prisma errors bubble up to worker/route error handlers, logged with context
- **Auth Errors:** JWT verification failure returns 401 Unauthorized

## Cross-Cutting Concerns

**Logging:** Pino logger with structured fields, child loggers per worker/request with contextual tags (worker, sourceId, jobId, format, tone)

**Validation:** Zod schemas for request bodies (createSourceSchema, loginSchema) and query params (paginationSchema)

**Authentication:** JWT bearer token (from Authorization header or ?token query), verified via @fastify/jwt plugin, attaches user payload to request.user

**Rate Limiting:** Fastify rate-limit plugin (100 requests per minute per IP) — prevents abuse during generation

**Status Transitions:**
- Source: PENDING → EXTRACTING → ANALYZING → READY (or FAILED at any step)
- Transformation: QUEUED → PROCESSING → DONE (or FAILED)

**Token Tracking:** Every transformation tracks inputTokens + outputTokens; User.tokensUsed incremented; UsageLog records action, model, tokens, metadata

**Pub/Sub Pattern:** Redis channels (source:status, transformation:status) broadcast status updates; workers publish, API SSE subscriber forwards to client

---

*Architecture analysis: 2025-05-07*
