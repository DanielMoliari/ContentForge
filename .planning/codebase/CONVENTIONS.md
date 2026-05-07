# Coding Conventions

**Analysis Date:** 2026-05-07

## Naming Patterns

**Files:**
- Route files: lowercase (`auth.ts`, `sources.ts`, `transformations.ts`)
- Service files: PascalCase (`LLMService.ts`, `ContentAnalyzer.ts`, `ExtractorFactory.ts`)
- Provider classes: PascalCase with "Provider" suffix (`GroqProvider.ts`, `GeminiProvider.ts`)
- Type/interface files: lowercase (`types.ts`)
- Utility files: lowercase (`logger.ts`, `crypto.ts`, `prisma.ts`, `redis.ts`)
- React components: PascalCase (`LoginPage.tsx`, `Spinner.tsx`, `AppLayout.tsx`)
- Custom hooks: camelCase with "use" prefix (`useAuth.ts`, `useSource.ts`)
- Store files: camelCase with "Store" suffix (`toastStore.ts`, `uiStore.ts`)

**Functions:**
- async functions: camelCase (`hashPassword`, `verifyPassword`, `generateStream`)
- handler functions: camelCase with descriptive prefix (`handleSubmit`, `publishStatusUpdate`)
- factory methods: camelCase with "create" or "build" prefix (`buildProvider`, `buildServer`)
- worker functions: camelCase with "start" prefix (`startExtractionWorker`, `startTransformationWorker`)
- private methods: camelCase with underscore prefix for truly private (not used, preference is just camelCase)

**Variables:**
- constants (env config): UPPER_SNAKE_CASE (`NODE_ENV`, `GROQ_API_KEY`, `JWT_SECRET`)
- local variables: camelCase (`sourceId`, `extractedContent`, `isAuthenticated`)
- boolean flags: camelCase prefixed with "is/has" (`isLoading`, `isAuthenticated`, `isDev`)
- counters/tracking: camelCase (`tokenCount`, `transformationCount`)
- timestamps: camelCase with "ms" suffix or descriptive name (`extractionMs`, `totalMs`, `tExtractStart`)

**Types:**
- Interfaces: PascalCase with optional "I" prefix for interface contracts (`ILLMProvider`, `IContentExtractor`)
- Type aliases: PascalCase (`RegisterInput`, `LoginInput`, `ExtractedContent`)
- Enum-like discriminated unions: UPPER_SNAKE_CASE for variant names (`PENDING`, `READY`, `FAILED`, `PROCESSING`)
- Generic type parameters: single uppercase letters or descriptive (`T`, `K`, `V`) or context-specific (`ExtractionJobData`)

## Code Style

**Formatting:**
- Tool: Prettier 2.1.0+
- Key settings from `.prettierrc`:
  - `semi: false` — No semicolons at end of statements
  - `singleQuote: true` — Use single quotes for strings
  - `tabWidth: 2` — 2-space indentation
  - `trailingComma: 'all'` — Trailing commas in objects/arrays
  - `printWidth: 100` — Line length limit
  - `arrowParens: 'always'` — Always include parens in arrow functions
  - `endOfLine: 'lf'` — Unix line endings

**Linting:**
- Tool: ESLint 8+ with TypeScript parser
- Config: `.eslintrc.json` at root
- Key rules:
  - `@typescript-eslint/no-explicit-any: error` — Forbid `any` type
  - `@typescript-eslint/no-unused-vars` — Unused vars error, except those prefixed with `_`
  - `@typescript-eslint/consistent-type-imports` — Use `type` imports for types only
  - `import/order` — Strict import grouping with alphabetical order
  - `no-console: warn` — Discourage console logs (use logger instead)

## Import Organization

**Order:**
1. Built-in Node.js modules (`util`, `crypto`, etc.)
2. External npm packages (`fastify`, `zod`, `axios`, etc.)
3. Internal absolute paths (using `@/` alias in React, relative paths in API)
4. Parent directory imports (`../lib/`, `../services/`)
5. Sibling imports (`./types.js`, `./index.js`)
6. Type-only imports (with `type` keyword)

**Example from `/packages/api/src/routes/auth.ts`:**
```typescript
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { ZodError } from 'zod'

import { hashPassword, verifyPassword } from '../lib/crypto.js'
import prisma from '../lib/prisma.js'
import { authenticate } from '../plugins/auth.js'
import { loginSchema, registerSchema } from '../schemas/auth.js'
```

**Example from `/packages/web/src/pages/LoginPage.tsx`:**
```typescript
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { useAuth } from '@/hooks/useAuth'
import { Spinner } from '@/components/ui/Spinner'
```

**Path Aliases:**
- Frontend (`packages/web`): `@/` points to `src/`
- API (`packages/api`): No alias; relative paths preferred
- Both use `.js` extensions in imports for ES modules

## Error Handling

**Patterns:**

1. **Type Guards for Zod Validation:**
   - Check `instanceof ZodError` for validation errors
   - Map to user-friendly messages via `err.errors.map(e => e.message).join(', ')`
   - Return 400 status with structured error response

   From `/packages/api/src/routes/auth.ts`:
   ```typescript
   try {
     body = registerSchema.parse(request.body)
   } catch (err) {
     if (err instanceof ZodError) {
       return reply.status(400).send({
         error: err.errors.map((e) => e.message).join(', '),
         statusCode: 400,
       })
     }
     throw err
   }
   ```

2. **Database Not Found Checks:**
   - Query with `findUnique` or `findFirst` then explicit null check
   - Return 404 with structured error response

   From `/packages/api/src/routes/sources.ts`:
   ```typescript
   const source = await prisma.source.findFirst({
     where: { id: request.params.id, userId: request.user.userId },
     include: { transformations: true },
   })

   if (!source) {
     return reply.status(404).send({ error: 'Source not found', statusCode: 404 })
   }
   ```

3. **Async/Await with Try/Catch:**
   - All async operations wrapped in try/catch
   - Log errors with context (worker ID, sourceId, jobId, etc.)
   - Rethrow after logging or return error response

   From `/packages/api/src/workers/extractionWorker.ts`:
   ```typescript
   try {
     // operation
     log.info({...}, '[extraction] Content extracted')
   } catch (err) {
     const errorMessage = err instanceof Error ? err.message : 'Unknown error'
     log.error({ err }, 'Extraction failed')
     await prisma.source.update({
       where: { id: sourceId },
       data: { status: 'FAILED', errorMessage },
     })
     throw err
   }
   ```

4. **Fastify Error Handler:**
   - Global error handler in `server.ts` catches unhandled errors
   - Returns generic "Internal Server Error" for 5xx, specific message for 4xx

   From `/packages/api/src/server.ts`:
   ```typescript
   server.setErrorHandler(
     (error: FastifyError, _request: FastifyRequest, reply: FastifyReply) => {
       const statusCode = error.statusCode ?? 500
       server.log.error({ err: error }, 'Unhandled error')
       void reply.status(statusCode).send({
         error: statusCode >= 500 ? 'Internal Server Error' : (error.message ?? 'An error occurred'),
         statusCode,
       })
     },
   )
   ```

5. **Custom Error Classes:**
   - Extend Error with code property for categorization

   From `/packages/api/src/services/extraction/types.ts`:
   ```typescript
   export class ExtractionError extends Error {
     constructor(
       message: string,
       public readonly code: 'FETCH_FAILED' | 'PARSE_FAILED' | 'RATE_LIMITED' | 'UNSUPPORTED_URL' | 'NO_CONTENT'
     ) { super(message); this.name = 'ExtractionError' }
   }
   ```

## Logging

**Framework:** Pino (structured logging)

**Patterns:**

1. **Logger Initialization:**
   - Create singleton instance in `packages/api/src/lib/logger.ts`
   - Uses pino-pretty in dev, structured JSON in production

   From `/packages/api/src/lib/logger.ts`:
   ```typescript
   const logger = pino({
     level: process.env['LOG_LEVEL'] ?? (isDev ? 'debug' : 'info'),
     ...(isDev ? { transport: { target: 'pino-pretty', options: { colorize: true } } } : {}),
   })
   ```

2. **Contextual Child Loggers:**
   - Create child loggers with context for async jobs
   - Include worker, sourceId, jobId for traceability

   From `/packages/api/src/workers/extractionWorker.ts`:
   ```typescript
   const log = logger.child({ worker: 'extraction', sourceId, jobId: job.id })
   log.info({ type: source.type, url: source.url }, '[extraction] Starting extraction')
   ```

3. **Tagged Log Messages:**
   - Use bracket prefix for log origin: `[extraction]`, `[analysis]`, `[llm]`, `[sources]`, `[pubsub]`
   - Provides easy grepping in logs

4. **Log Levels:**
   - `debug`: detailed tracing (connection info, detailed job state)
   - `info`: normal operations (job enqueued, stage complete)
   - `warn`: fallback behaviors (LLM fallover, rate limit encountered)
   - `error`: failures that need attention (extraction failed, database error)

5. **Frontend:**
   - Uses `console` only in seed/demo scripts
   - ESLint warns on console usage (encourage logger-based approach if implemented)

## Comments

**When to Comment:**
- Complex algorithms or non-obvious logic
- Business rule decisions (e.g., why concatenate system prompts instead of passing separately)
- Integration points with external services
- Workarounds or temporary solutions
- Generally prefer self-documenting code via clear naming

**JSDoc/TSDoc:**
- Used sparingly; TypeScript types are primary documentation
- Interface/class documentation for public APIs
- Function parameter/return documentation when type inference insufficient

From `/packages/api/src/services/extraction/types.ts`:
```typescript
export interface ExtractionInput {
  type: 'YOUTUBE' | 'ARTICLE' | 'TWITTER' | 'TEXT'
  url?: string
  rawContent?: string
}
```

## Function Design

**Size:**
- Prefer functions under 50 lines
- Route handlers avg 20–40 lines including validation
- Complex extraction/analysis broken into service classes

**Parameters:**
- Prefer objects for multiple parameters (especially configs)
- Destructure parameters with type annotations
- Use optional chaining and nullish coalescing for defaults

From `/packages/api/src/routes/auth.ts`:
```typescript
fastify.post(
  '/register',
  async (request: FastifyRequest, reply: FastifyReply) => {
    // ...
  },
)
```

**Return Values:**
- Explicit return types always on async functions
- Use `Promise<void>` for side-effect-only functions
- Use `Promise<T>` for data-returning functions
- Generator functions use `AsyncGenerator<string>` for streaming

From `/packages/api/src/services/llm/LLMService.ts`:
```typescript
async generate(request: LLMRequest): Promise<LLMResponse> { ... }
async *generateStream(request: LLMRequest): AsyncGenerator<string> { ... }
estimateTokens(text: string): number { ... }
```

## Module Design

**Exports:**
- Named exports preferred over default exports (except route modules)
- Type exports use `export type { TypeName }`
- Barrel files (`index.ts`) re-export public API

From `/packages/api/src/services/extraction/index.ts`:
```typescript
export { ExtractorFactory } from './ExtractorFactory.js'
export { ExtractionError, type ExtractionInput, type ExtractedContent } from './types.js'
```

**Barrel Files:**
- Used to simplify imports in service layers
- `packages/api/src/services/llm/index.ts` exports `getLLMService()`
- `packages/web/src/types/index.ts` exports all domain types

**Service Patterns:**
- Implement interface contracts (`ILLMProvider`, `IContentExtractor`)
- Singleton services instantiated once and reused (`getLLMService()`)
- Factory pattern for pluggable implementations (`ExtractorFactory`, `buildProvider()`)

## TypeScript Strictness

**Configuration from `tsconfig.base.json`:**
- `strict: true` — All strict options enabled
- `exactOptionalPropertyTypes: true` — No implicit `undefined` in optional props
- `noUncheckedIndexedAccess: true` — Index access returns `T | undefined`
- `noImplicitOverride: true` — Override keyword required when shadowing parent
- `noPropertyAccessFromIndexSignature: true` — Forbid accessing properties via index signature

**Patterns:**
- Type inference preferred where types are obvious
- Explicit types on function parameters and returns
- Use type predicates for narrowing: `const valid = await verifyPassword(...)`
- Use `unknown` instead of `any` for error types

From `/packages/api/src/services/llm/LLMService.ts`:
```typescript
function isRateLimitOrServiceError(err: unknown): boolean {
  if (err instanceof Error) {
    const msg = err.message.toLowerCase()
    if (msg.includes('rate limit') || msg.includes('overloaded')) return true
  }
  if (typeof err === 'object' && err !== null) {
    const status = (err as Record<string, unknown>)['status']
    if (status === 429 || status === 503) return true
  }
  return false
}
```

---

*Convention analysis: 2026-05-07*
