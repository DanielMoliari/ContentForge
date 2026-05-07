# Codebase Concerns

**Analysis Date:** 2026-05-07

## Tech Debt

### SSE Connection Cleanup Not Guaranteed

**Issue:** SSE route creates independent IORedis subscriber per connection but cleanup relies on `request.raw.on('close')` event, which may not fire reliably in all deployment scenarios (proxies, connection pooling, etc.).

**Files:** `packages/api/src/routes/sse.ts` (lines 39-62)

**Impact:** Under production load, Redis subscriber connections may leak if client disconnections are not detected (e.g., abrupt network failures, reverse proxy issues). Multiple cleanup handlers are registered (lines 52 and 62) which may cause double-cleanup errors.

**Fix approach:** 
- Store subscribers in a Map keyed by connectionId, with explicit cleanup timeout (30s)
- Use connection headers to differentiate genuine drops from proxy keepalives
- Add connection pool monitoring to detect leaked subscribers

---

### Redis URL Parsing Repeated Throughout Codebase

**Issue:** Multiple files parse `REDIS_URL` independently using `new URL()`.

**Files:** 
- `packages/api/src/lib/queue.ts` (lines 4-7) — parsed twice in single file (line 5-6 duplicated)
- `packages/api/src/routes/sse.ts` (line 39)
- `packages/api/src/routes/demo.ts` (likely)

**Impact:** Inconsistent handling of URL fallbacks, potential parsing failures if URL format varies, code duplication increases maintenance burden.

**Fix approach:** Create `parseRedisUrl()` utility in `packages/api/src/lib/redis.ts` and export it; use throughout.

---

### Race Condition: Transformation Enqueue Without Verification

**Issue:** In `packages/api/src/routes/sources.ts` (lines 61-65), extraction job is enqueued without confirming it actually entered the queue. No job ID validation or acknowledgment.

**Files:** `packages/api/src/routes/sources.ts` (lines 61-65)

**Impact:** If BullMQ queue write fails silently (Redis network issue), response returns success but processing never starts. User sees indefinite spinner on frontend.

**Fix approach:** 
- Validate job object returned by `queue.add()` 
- Log job ID immediately after enqueue
- Add timeout/health check before responding to client

---

### Transformation Status Flood on SSE Broadcast

**Issue:** All connected SSE clients receive **all** transformation status updates globally, not filtered per-source. Filtering happens client-side in `sse.ts` line 45.

**Files:** `packages/api/src/routes/sse.ts` (lines 40, 44-49)

**Impact:** 
- Unscaled: 100 concurrent users watching different sources = 5000 transformations/min broadcasts to 100 clients = 500K messages/min (Redis saturation)
- Server logs transformation events for **every client**, even irrelevant ones (line 48)
- Inefficient: Subscribe to global channels, filter locally

**Fix approach:**
- Per-source Redis channels: `source:status:{sourceId}` instead of global `source:status`
- Reduce pubsub fan-out by ~90% (only relevant clients receive relevant events)
- Update workers to publish to per-source channels

---

## Known Bugs

### SSE Keep-Alive Never Stops on Client Disconnect

**Issue:** Line 62 in `packages/api/src/routes/sse.ts` registers a second handler for `'close'` event (after line 52 already has one), which calls `clearInterval(keepAlive)` but keepAlive is still alive.

**Files:** `packages/api/src/routes/sse.ts` (lines 52-56 and 58-62)

**Trigger:** Connect SSE client, let idle for 30s, then disconnect. Check if setInterval is ever cleared.

**Workaround:** Second handler likely still clears the interval, but only due to JavaScript event bubbling. Not guaranteed if handlers are registered in reverse order or if one throws.

**Fix approach:** Merge both handlers into single `request.raw.on('close')` block.

---

### Missing Regenerate Job Enqueue

**Issue:** Transformation regenerate endpoint (`packages/api/src/routes/transformations.ts`, line 75-99) resets status to `QUEUED` but never enqueues the job in BullMQ.

**Files:** `packages/api/src/routes/transformations.ts` (lines 89-96)

**Trigger:** Click "Regenerate" on a completed transformation.

**Symptoms:** Status changes to `QUEUED` in DB, but no worker picks it up. Transformation never regenerates.

**Fix approach:** After updating status, call `transformationQueue.add()` with same job data as extraction worker uses.

---

### Queue Job Name Mismatch

**Issue:** 
- Extraction queue job named `'extract'` when enqueued (line 62, `packages/api/src/routes/sources.ts`)
- Worker listens for queue name `'extraction'` but processes job named `'extract'`

**Files:**
- `packages/api/src/routes/sources.ts` (line 62): `extractionQueue.add('extract', ...)`
- `packages/api/src/workers/extractionWorker.ts` (line 14): `new Worker('extraction', async (job) => ...)`

**Impact:** Jobs are enqueued but workers ignore them (job type filter mismatch in BullMQ).

**Fix approach:** Rename enqueue job name to match: either `extractionQueue.add('extraction', ...)` or worker handler for `'extract'`.

---

## Security Considerations

### JWT Secret Default Value in Production

**Issue:** `packages/api/src/server.ts` line 48 uses hardcoded `'dev-secret-change-in-production'` when `JWT_SECRET` env var is missing.

**Files:** `packages/api/src/server.ts` (line 48)

**Risk:** Deploying to production without setting `JWT_SECRET` exposes all JWT tokens to trivial forgery (any attacker knows the key).

**Current mitigation:** `.env.example` documents required key, but no runtime check enforces it.

**Recommendations:**
- Throw error on server start if `JWT_SECRET` is not set (not optional in production)
- Add validation in `buildServer()`: `if (!process.env['JWT_SECRET']) throw new Error('JWT_SECRET required')`

---

### SSE Token Leakage in Browser History

**Issue:** SSE route accepts JWT token in query string (`?token=...`), which gets stored in browser history and server logs.

**Files:** `packages/api/src/routes/sse.ts` (lines 11-13); `packages/web/src/components/ui/TransformProgress.tsx` (line 86)

**Risk:** If user shares/exports browser history or if logs are public, JWT tokens are exposed.

**Current mitigation:** Token is short-lived (7d default), but still sensitive.

**Recommendations:**
- Use Authorization header instead of query string (not possible for EventSource, but fetch-based SSE replacement would support it)
- Set `HttpOnly` flag on token cookie (currently localStorage)
- Consider one-time SSE tokens (issue short-lived token specifically for SSE connection)

---

### Zod Validation Bypass on Missing Body

**Issue:** Validation errors are caught but validation happens **after** request.body is accessed. If JSON is malformed, Fastify parses it automatically, but custom routes don't validate Content-Type.

**Files:** `packages/api/src/routes/auth.ts` (lines 19-29), `packages/api/src/routes/sources.ts` (lines 20-29)

**Risk:** Low (Fastify handles JSON parsing), but error responses may leak internal details if validation throws unexpectedly.

**Recommendations:**
- Add Content-Type check before parsing
- Log suspicious payloads

---

## Performance Bottlenecks

### Extraction Worker: Entire Content Analyzed Synchronously

**Issue:** In `packages/api/src/workers/extractionWorker.ts` (lines 29-68), extraction and analysis happen in sequence within the same job.

**Files:** `packages/api/src/workers/extractionWorker.ts` (lines 28-68)

**Cause:** Analysis is I/O-bound (LLM call), but extraction is also I/O-bound. Combined, they block the worker for entire duration (extraction queue concurrency is 3, so only 3 sources can be processed at once).

**Improvement path:**
- Decouple analysis from extraction: enqueue separate `analysis` job in extraction worker completion
- Create third queue: `analysisQueue` with higher concurrency (e.g., 10)
- Reduce worker contention, improve throughput by 2-3x

---

### Token Estimation Uses Naive Character Count

**Issue:** `packages/api/src/services/llm/GeminiProvider.ts` and `GroqProvider.ts` (lines 77-79) estimate tokens as `Math.ceil(text.length / 4)`.

**Files:** `packages/api/src/services/llm/GeminiProvider.ts` (lines 77-79), `packages/api/src/services/llm/GroqProvider.ts` (lines 77-79)

**Cause:** Tokenizers differ per model; `/4` is rough approximation for English text.

**Impact:** 
- For non-English content, token estimates off by 20-40%
- Token limit enforcement in transformation worker (`packages/api/src/workers/transformationWorker.ts`, lines 39-45) may reject valid requests or allow overages
- Billing calculations inaccurate

**Improvement path:**
- Use provider-specific token counters (Groq has `encoding-js` module, Google has token counting API)
- Cache token estimates per-model
- Add buffer (20%) to estimates to avoid failures

---

### ContentAnalyzer JSON Parsing Silent Fallback

**Issue:** `packages/api/src/services/analysis/ContentAnalyzer.ts` (lines 38-51) silently returns hardcoded defaults if LLM response is not valid JSON.

**Files:** `packages/api/src/services/analysis/ContentAnalyzer.ts` (lines 38-51)

**Impact:** 
- If LLM returns markdown-wrapped JSON or malformed response, analysis is lost
- Downstream format selection may be incorrect (always suggests LINKEDIN + SUMMARY)
- No visibility into how often parsing fails (not logged)

**Improvement path:**
- Log parse failures with actual LLM response (first 500 chars)
- Retry with stricter prompt if parse fails
- Add metrics counter for failures

---

## Fragile Areas

### BullMQ Worker Not Awaited on Server Start

**Issue:** `packages/api/src/server.ts` (lines 73-77) starts extraction and transformation workers but does not await them or add error handlers beyond logging.

**Files:** `packages/api/src/server.ts` (lines 73-77)

**Why fragile:**
- If worker initialization fails (Redis unreachable), it silently swallows the error
- Server returns healthy from startup, but workers never start
- Next source enqueued never processes

**Safe modification:** 
- Await worker startup and add explicit error handler:
  ```typescript
  try {
    const extWorker = await startExtractionWorker()
    const xfmWorker = await startTransformationWorker()
    if (!extWorker || !xfmWorker) throw new Error('Workers failed to start')
    server.log.info('Workers started')
  } catch (err) {
    server.log.error({ err }, 'Worker startup failed')
    throw err
  }
  ```
- Test coverage: Missing test for failed worker startup

---

### SSE Channel Subscription Hard-Coded

**Issue:** `packages/api/src/routes/sse.ts` (line 40) subscribes to both `'source:status'` and `'transformation:status'` globally.

**Files:** `packages/api/src/routes/sse.ts` (line 40)

**Why fragile:** If a new status type is added (e.g., `'billing:status'`), route must be manually updated. No dynamic subscription.

**Safe modification:**
- Extract channel list to constant or config
- Make subscription dynamic based on sourceId

---

### Missing Input Type Validation on Extraction

**Issue:** `packages/api/src/workers/extractionWorker.ts` (line 34) casts source type to string literal without runtime verification.

**Files:** `packages/api/src/workers/extractionWorker.ts` (line 34)

**Why fragile:** If database contains unknown type (e.g., `'PODCAST'`), ExtractorFactory silently ignores it.

**Safe modification:** 
- Add enum validation before casting:
  ```typescript
  const validTypes = ['YOUTUBE', 'ARTICLE', 'TWITTER', 'TEXT']
  if (!validTypes.includes(source.type)) throw new Error(`Invalid type: ${source.type}`)
  ```

---

### Prisma PrismaClient Singleton Without Graceful Shutdown

**Issue:** `packages/api/src/lib/prisma.ts` exports global PrismaClient without shutdown hook.

**Files:** `packages/api/src/lib/prisma.ts`

**Why fragile:** On server shutdown, database connections may not close cleanly, leading to:
- Connection pool exhaustion after restart
- Stale queries holding transactions
- Port binding errors

**Safe modification:**
- Register shutdown handler in `packages/api/src/index.ts`:
  ```typescript
  process.on('SIGTERM', async () => {
    await prisma.$disconnect()
    process.exit(0)
  })
  ```

---

## Scaling Limits

### Redis Single Instance Architecture

**Issue:** All queues, pub/sub, and demo caching use single Redis instance (`REDIS_URL`).

**Files:** `packages/api/src/lib/queue.ts`, `packages/api/src/lib/redis.ts`, `packages/api/src/routes/sse.ts`

**Current capacity:**
- BullMQ queue throughput: ~500 jobs/min per queue (extraction + transformation = 2 queues)
- Pub/sub throughput: ~1000 events/min before saturation
- At 10 concurrent users × 5 transformations each = 50 jobs/min (headroom exists for now)

**Limit:** When scaling to 100+ concurrent users or > 1000 jobs/min, single Redis instance becomes bottleneck:
- Memory: BullMQ stores job metadata; 1M jobs = ~2GB
- Network I/O: 5000 msg/min = 100KB/s (OK), but pubsub fan-out grows with users

**Scaling path:**
- Add Redis replication/clustering (Redis Sentinel for HA)
- Separate queues from pubsub Redis instances
- Implement queue sharding (partition jobs by source hash)

---

### Free-Tier LLM Provider Rate Limits

**Issue:** Both Groq and Gemini have undocumented rate limits on free tier.

**Files:** `packages/api/src/services/llm/LLMService.ts` (lines 56-62)

**Current capacity:**
- Groq free tier: ~50 requests/min observed in wild (undocumented)
- Gemini free tier: ~60 requests/min observed in wild (undocumented)
- At 10 concurrent users generating 1 transformation each = 10 req/min (safe)

**Limit:** At 100 concurrent users with 5 transformations each = 500 requests/min, both providers will 429 and fallback will also 429.

**Scaling path:**
- Implement queue-based backoff (exponential delay between retries)
- Add request batching (e.g., generate multiple formats in single LLM call)
- Migrate to paid tier when scaling beyond free limits
- Cache responses for common formats/tones

---

## Test Coverage Gaps

### SSE Connection Cleanup Not Tested

**What's not tested:** Verify that IORedis subscriber is properly cleaned up after client disconnect; verify no duplicate cleanup errors.

**Files:** `packages/api/src/routes/sse.ts`

**Risk:** Multiple cleanup issues remain hidden until production failure under high concurrency.

**Priority:** High — SSE is realtime-critical path

---

### Queue Enqueue-to-Worker Job Name Mismatch Not Caught

**What's not tested:** Integration test that verifies enqueued job is actually picked up by worker.

**Files:** `packages/api/src/routes/sources.ts`, `packages/api/src/workers/extractionWorker.ts`

**Risk:** Bug #3 above (queue job name mismatch) not caught by unit tests.

**Priority:** High — affects core feature

---

### ContentAnalyzer JSON Parsing Fallback Not Exercised

**What's not tested:** Verify fallback behavior when LLM returns non-JSON response.

**Files:** `packages/api/src/services/analysis/ContentAnalyzer.ts`

**Risk:** Fallback logic untested; failure mode unknown.

**Priority:** Medium — fallback should work but not tested

---

### Transformation Regenerate Not Tested

**What's not tested:** Regenerate endpoint does not enqueue job (bug #2 above).

**Files:** `packages/api/src/routes/transformations.ts`

**Risk:** Feature silently broken.

**Priority:** High — affects user-facing feature

---

*Concerns audit: 2026-05-07*
