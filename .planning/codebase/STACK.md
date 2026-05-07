# Technology Stack

**Analysis Date:** 2026-05-07

## Languages

**Primary:**
- TypeScript 5.4.5 (strict mode) - Both frontend and backend, shared base config at `tsconfig.base.json`
- JavaScript (ES2022 target, ESNext module output) - Runtime for Node.js and browser

**Secondary:**
- JSON (config, data) - Prisma schema, environment variables, build outputs
- SQL - PostgreSQL database queries via Prisma ORM

## Runtime

**Environment:**
- Node.js 20+ (required in `package.json` engines)
- Browser - React 18.3 SPA running in modern browsers

**Package Manager:**
- pnpm 9.0.0 (required in `package.json` packageManager field)
- Lockfile: `pnpm-lock.yaml` (expected, workspace monorepo)

## Frameworks

**Core Backend:**
- Fastify 4.27 - REST API framework with plugin system at `packages/api/src/server.ts`

**Core Frontend:**
- React 18.3.1 - UI framework with hooks, strict TypeScript
- Vite 5.3.1 - Dev server and bundler at `packages/web/vite.config.ts`
- React Router 6.23.1 - Client-side routing in `packages/web/src/pages/`

**State Management:**
- Zustand 5.0.12 - Lightweight store for app state (toast notifications at `packages/web/src/stores/`)
- TanStack Query 5.40.0 - Server state + caching, configured with 2s polling fallback

**Styling:**
- TailwindCSS 3.4.4 - Utility-first CSS with dark mode class strategy at `packages/web/tailwind.config.ts`
- PostCSS 8.4.38 - CSS processing (autoprefixer, TailwindCSS plugins)
- tailwind-merge 2.3.0 - Utility class conflict resolution

**Testing:**
- No test framework detected (none configured in `package.json`)

**Build/Dev Tools:**
- TypeScript Compiler (tsc) - Type checking, compilation for both packages
- ESLint 8.57 - Linting (plugins: typescript, import, react, react-hooks)
- Prettier 3.2.5 - Code formatting with no-semicolon style
- tsx 4.15.7 - TypeScript executor for Node scripts (dev mode, database seeds)

## Key Dependencies

**Critical Backend:**
- `@prisma/client` 5.15.0 - ORM and schema management at `packages/api/prisma/schema.prisma`
- `prisma` 5.15.0 - CLI for migrations (included in deps, not devDeps per project memory)
- `ioredis` 5.4.1 - Redis client for pub/sub and BullMQ connection at `packages/api/src/lib/redis.ts`
- `bullmq` 5.7.1 - Job queue library (extraction, transformation pipelines) at `packages/api/src/lib/queue.ts`
- `openai` 6.35.0 - OpenAI SDK for Groq and Gemini API compatibility layer at `packages/api/src/services/llm/`

**API Security & Features:**
- `@fastify/jwt` 8.0.1 - JWT authentication plugin at `packages/api/src/plugins/auth.ts`
- `@fastify/cors` 9.0.1 - CORS middleware at `packages/api/src/server.ts`
- `@fastify/helmet` 11.1.1 - HTTP security headers
- `@fastify/rate-limit` 9.1.0 - Rate limiting (100 requests/minute)
- `@fastify/swagger` 8.14.0 + `@fastify/swagger-ui` 3.0.0 - OpenAPI 3.0 docs at `/docs`
- `@fastify/websocket` 8.3.1 - WebSocket support (currently unused)

**Validation & Schema:**
- `zod` 3.23.8 - TypeScript-first validation with Fastify type provider at `packages/api/src/schemas/`
- `fastify-type-provider-zod` 2.1.0 - Zod integration for Fastify request/response typing

**Content Extraction:**
- `youtube-transcript` 1.3.1 - Fetch YouTube transcripts (no API key) at `packages/api/src/services/extraction/YouTubeExtractor.ts`
- `@mozilla/readability` 0.6.0 - Article text extraction via Readability algorithm at `packages/api/src/services/extraction/ArticleExtractor.ts`
- `cheerio` 1.2.0 - jQuery-like DOM parsing for article extraction
- `jsdom` 29.1.0 - DOM implementation for Readability article parsing
- `@types/jsdom` 21.1.7 - Type definitions for jsdom

**Logging:**
- `pino` 9.2.0 - Structured JSON logging at `packages/api/src/lib/logger.ts`
- `pino-pretty` 11.2.1 - Pretty console output in development

**Frontend HTTP:**
- `axios` 1.7.2 - HTTP client with interceptor for JWT auth in `packages/web/src/lib/api.ts`
- `clsx` 2.1.1 - Conditional CSS class concatenation

**Utilities:**
- `dotenv` 16.4.5 - Environment variable loading at app startup
- `fastify-plugin` 5.1.0 - Plugin wrapper for Fastify plugins

## Configuration

**Environment Variables:**
- `.env.example` at root documents all required vars: `GROQ_API_KEY`, `GEMINI_API_KEY`, `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `NODE_ENV`, `PORT`, `FRONTEND_URL`, optional S3 keys
- Never read actual `.env` file (contains secrets)

**TypeScript:**
- `tsconfig.base.json` - Shared config (ES2022 target, strict mode, path aliases)
- `packages/api/tsconfig.json` - Backend with `@/*` alias pointing to `src/`
- `packages/web/tsconfig.json` - Frontend (no path alias visible in read, but Vite has `@/` alias)

**Code Style:**
- `.eslintrc.json` - Root config: TypeScript parser, recommended + type-checking rules, import sorting, no-console warn
- `.prettierrc` - No semicolons, single quotes, 100 char line width, trailing commas

**Build Configuration:**
- `packages/web/vite.config.ts` - React plugin, proxy `/api` to `http://localhost:15192`, port `22451`
- `packages/web/tailwind.config.ts` - Custom zinc/amber color palette, Inter font, animations (fade-in, slide-up, shimmer, progress)

**Monorepo:**
- Root `package.json` uses pnpm workspaces at `packages/*`
- Workspace scripts: `dev`, `build`, `lint`, `typecheck`, `format`, `clean`

## Platform Requirements

**Development:**
- Node.js 20+
- pnpm 9+
- PostgreSQL (test uses `.env` with `DATABASE_URL=postgresql://...`)
- Redis (test uses `REDIS_URL=redis://...`)

**Production:**
- Node.js 20+ runtime
- PostgreSQL database
- Redis for BullMQ queues and pub/sub
- Groq API (free tier llama-3.1-8b-instant)
- Google Gemini API (free tier gemini-2.5-flash as fallback)

---

*Stack analysis: 2026-05-07*
