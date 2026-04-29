# ContentForge — Project Memory

## Project Description

ContentForge is a content repurposing platform that transforms any piece of content (video, article, podcast, thread) into multiple platform-specific formats: LinkedIn posts, Twitter/X threads, newsletters, carousels, and executive summaries. It uses LLMs (Anthropic/OpenAI) with customizable tone-of-voice profiles to generate contextually appropriate content for each platform.

---

## Stack

### Frontend (packages/web)
- React 18.3
- Vite 5.3
- TypeScript 5.4 (strict)
- TailwindCSS 3.4 (dark mode by default)
- React Router 6
- TanStack Query 5
- Axios

### Backend (packages/api)
- Node.js 20+
- Fastify 4
- TypeScript 5.4 (strict)
- Prisma 5 (ORM + migrations)
- BullMQ 5 (async job queues)
- ioredis (Redis client)
- Pino (logging)
- Zod (validation)
- JWT (@fastify/jwt)

### Infra / Services
- pnpm workspaces (monorepo)
- PostgreSQL (DATABASE_URL)
- Redis (REDIS_URL + BullMQ)
- Anthropic API (primary LLM — claude-sonnet-4-5 / claude-haiku-3-5)
- OpenAI API (fallback LLM — gpt-4o-mini)

---

## Architecture

Monorepo with two packages: `packages/web` (React SPA served by Vite, proxies /api to backend) and `packages/api` (Fastify REST API). Content processing runs as an async BullMQ pipeline across three queues: extraction → analysis → generation. LLM calls use an adapter pattern (AnthropicAdapter primary, OpenAIAdapter fallback). Content extractors use a factory pattern (YouTubeExtractor, ArticleExtractor, TwitterExtractor, PlainTextExtractor). Full diagrams in docs/ARCHITECTURE.md.

---

## Features Implemented

- [x] Monorepo structure (pnpm workspaces)
- [x] TypeScript strict config (shared + per-package)
- [x] ESLint + Prettier
- [x] TailwindCSS with dark mode + brand colors
- [x] Fastify server with CORS, Helmet, Rate Limit, JWT
- [x] Health check endpoint (GET /health)
- [x] React app bootstrapped with Vite
- [x] TanStack Query + React Router setup
- [x] Global CSS with design tokens (card, btn-primary, input, skeleton)
- [x] .env.example with all required variables
- [x] Prisma schema (User, Source, Transformation, Template, UsageLog)
- [x] Database migration SQL (prisma/migrations/20240101000000_init)
- [x] BullMQ + ioredis added to api dependencies
- [x] docs/PIPELINE.md — 4-step async pipeline design
- [x] docs/ARCHITECTURE.md — full system diagram + patterns
- [x] docs/PROMPTS.md — system prompts for all 5 formats × 4 tones
- [x] Visual style chosen: Dark Amber (#5) — zinc-950 bg, amber-500 accent, Inter font
- [x] Design system — tailwind.config.ts with zinc/amber palette, animation tokens
- [x] Global CSS — .btn-primary/secondary/ghost, .card, .input, .badge-*, .skeleton, .divider-amber
- [x] API lib files — prisma.ts, redis.ts, logger.ts, crypto.ts (Node scrypt, no bcrypt)
- [x] Auth plugin — JWT authenticate hook for protected routes
- [x] Zod schemas — registerSchema, loginSchema, createSourceSchema, paginationSchema
- [x] API routes — POST/GET /auth (register, login, me), CRUD /sources, GET/PATCH/POST /transformations
- [x] Frontend types — User, Source, Transformation, TransformationFormat, Tone, etc.
- [x] Frontend lib — axios client with JWT interceptor, auth localStorage helpers
- [x] Zustand toast store — success/error/info toasts with auto-dismiss
- [x] UI components — Spinner, Badge, Tabs, ToastContainer
- [x] AppLayout — sidebar with nav links, user info, logout
- [x] Pages — Login, Register, Dashboard (with skeletons), NewSource, Results
- [x] React Router — protected routes, redirect to /login if unauthenticated

---

## Features Pending

- [ ] LLM service layer (Anthropic + OpenAI adapters)
- [ ] Content extractors (YouTube, Article, Twitter, PlainText)
- [ ] BullMQ workers (extraction, analysis, generation queues)
- [ ] WebSocket real-time job status updates
- [ ] Demo mode (pre-cached Redis results)
- [ ] User settings page
- [ ] Token usage tracking UI

---

## Technical Decisions

| Decision | Choice | Reason |
|---|---|---|
| Monorepo tool | pnpm workspaces | Simple, no extra build orchestration needed at this scale |
| Frontend framework | React + Vite | Fast DX, broad ecosystem |
| API framework | Fastify | Faster than Express, built-in schema validation hooks |
| Styling | TailwindCSS | Utility-first, easy dark mode, no CSS-in-JS overhead |
| Validation | Zod | End-to-end type inference, works with Fastify schemas |
| LLM primary | Anthropic | Better long-form content quality |

---

## Problems & Solutions

_None yet._

---

## Key File Locations

```
contentforge/
├── packages/
│   ├── web/
│   │   ├── src/
│   │   │   ├── components/   # Shared UI components
│   │   │   ├── pages/        # Route-level components
│   │   │   ├── hooks/        # Custom React hooks
│   │   │   ├── lib/          # Utilities, API client
│   │   │   ├── stores/       # State management
│   │   │   └── types/        # TypeScript types
│   │   ├── vite.config.ts
│   │   └── tailwind.config.ts
│   └── api/
│       └── src/
│           ├── routes/       # Fastify route handlers
│           ├── services/     # Business logic
│           ├── plugins/      # Fastify plugins
│           ├── schemas/      # Zod schemas
│           ├── lib/          # Utilities
│           └── types/        # TypeScript types
├── tsconfig.base.json        # Shared TS config
├── .eslintrc.json            # Root ESLint config
├── .prettierrc               # Prettier config
└── CLAUDE.md                 # This file
```
