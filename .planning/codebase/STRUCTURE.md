# Codebase Structure

**Analysis Date:** 2025-05-07

## Directory Layout

```
ContentForge/
├── packages/
│   ├── api/                     # Backend server (Fastify REST API)
│   │   ├── src/
│   │   │   ├── index.ts         # Entry point: load env, start server
│   │   │   ├── server.ts        # Server factory: plugins, routes, workers
│   │   │   ├── routes/          # Fastify route handlers
│   │   │   │   ├── auth.ts      # Register, login, me endpoints
│   │   │   │   ├── sources.ts   # POST/GET/DELETE /sources CRUD
│   │   │   │   ├── transformations.ts  # GET/:id, PATCH/:id, POST/:id/regenerate
│   │   │   │   ├── sse.ts       # GET /source/:id server-sent events
│   │   │   │   ├── billing.ts   # GET /usage token metrics
│   │   │   │   ├── templates.ts # GET/POST/DELETE /templates
│   │   │   │   └── demo.ts      # GET /sources, /sources/:slug demo mode
│   │   │   ├── services/        # Business logic
│   │   │   │   ├── extraction/  # Content extraction abstraction
│   │   │   │   │   ├── types.ts # IContentExtractor interface
│   │   │   │   │   ├── ExtractorFactory.ts  # Routes by type
│   │   │   │   │   ├── YouTubeExtractor.ts  # youtube-transcript API
│   │   │   │   │   ├── ArticleExtractor.ts  # Readability + Cheerio parsing
│   │   │   │   │   ├── TwitterExtractor.ts  # oEmbed API
│   │   │   │   │   ├── TextExtractor.ts     # Passthrough for raw text
│   │   │   │   │   └── index.ts # Re-exports
│   │   │   │   ├── analysis/    # Structured content analysis
│   │   │   │   │   ├── ContentAnalyzer.ts   # JSON analysis via LLM
│   │   │   │   │   └── index.ts
│   │   │   │   └── llm/         # Language model abstraction
│   │   │   │       ├── types.ts # ILLMProvider, LLMRequest/Response
│   │   │   │       ├── LLMService.ts        # Primary + fallback logic
│   │   │   │       ├── GroqProvider.ts      # Groq adapter (primary)
│   │   │   │       ├── GeminiProvider.ts    # Gemini adapter (fallback)
│   │   │   │       ├── PromptBuilder.ts     # 5 formats × 4 tones templates
│   │   │   │       └── index.ts # Exports
│   │   │   ├── plugins/         # Fastify plugins
│   │   │   │   └── auth.ts      # JWT decorator + authenticate pre-handler
│   │   │   ├── schemas/         # Zod validation schemas
│   │   │   │   ├── auth.ts      # registerSchema, loginSchema
│   │   │   │   └── source.ts    # createSourceSchema, paginationSchema
│   │   │   ├── workers/         # BullMQ job workers
│   │   │   │   ├── extractionWorker.ts     # Extract → Analyze pipeline
│   │   │   │   └── transformationWorker.ts # Generate via LLM
│   │   │   ├── lib/             # Utilities & clients
│   │   │   │   ├── prisma.ts    # Prisma singleton client
│   │   │   │   ├── redis.ts     # ioredis singleton client
│   │   │   │   ├── logger.ts    # Pino logger singleton
│   │   │   │   ├── queue.ts     # BullMQ queue instances (extraction, transformation)
│   │   │   │   ├── crypto.ts    # Node.js scrypt helpers
│   │   │   │   └── seed-demo.ts # Demo data seeder
│   │   │   └── types/           # TypeScript definitions
│   │   │       └── index.ts     # JwtPayload, Fastify module augmentation
│   │   ├── prisma/              # Database
│   │   │   ├── schema.prisma    # User, Source, Transformation, Template, UsageLog
│   │   │   └── migrations/      # Version-controlled migration history
│   │   │       └── 20240101000000_init/
│   │   ├── package.json         # Dependencies
│   │   └── tsconfig.json        # TypeScript config
│   │
│   ├── web/                     # Frontend SPA (React + Vite)
│   │   ├── src/
│   │   │   ├── main.tsx         # React entry point
│   │   │   ├── App.tsx          # Router + protected routes + QueryClient
│   │   │   ├── index.css        # Global styles (Tailwind)
│   │   │   ├── components/      # Reusable UI components
│   │   │   │   ├── layout/
│   │   │   │   │   └── AppLayout.tsx  # Sidebar + outlet (protected routes)
│   │   │   │   └── ui/
│   │   │   │       ├── Spinner.tsx      # Loading indicator
│   │   │   │       ├── Tabs.tsx         # Tab switcher
│   │   │   │       ├── Badge.tsx        # Status badges
│   │   │   │       ├── Toast.tsx        # Toast notifications
│   │   │   │       ├── ToneSelector.tsx # Tone picker component
│   │   │   │       ├── FormatSelector.tsx # Format checkboxes
│   │   │   │       ├── URLInput.tsx     # URL input with type detection
│   │   │   │       ├── ContentEditor.tsx # Editable content area
│   │   │   │       ├── TransformProgress.tsx # Progress tracker with SSE/polling
│   │   │   │       └── CarouselPreview.tsx # Carousel format preview
│   │   │   ├── pages/           # Route-level components
│   │   │   │   ├── LandingPage.tsx      # / public marketing
│   │   │   │   ├── LoginPage.tsx        # /login form
│   │   │   │   ├── RegisterPage.tsx     # /register form
│   │   │   │   ├── DashboardPage.tsx    # /dashboard sources list with skeletons
│   │   │   │   ├── NewSourcePage.tsx    # /new source submission + progress
│   │   │   │   ├── SourceDetailPage.tsx # /source/:id results + regenerate
│   │   │   │   ├── ResultsPage.tsx      # /results (deprecated?)
│   │   │   │   ├── TemplatesPage.tsx    # /templates custom templates CRUD
│   │   │   │   ├── UsagePage.tsx        # /usage token metrics chart
│   │   │   │   └── SettingsPage.tsx     # /settings user profile
│   │   │   ├── hooks/           # Custom React hooks (TanStack Query)
│   │   │   │   ├── useAuth.ts   # Login, register, logout, current user
│   │   │   │   ├── useSource.ts # Query/mutate sources
│   │   │   │   ├── useTransformations.ts # Query/mutate transformations
│   │   │   │   ├── useTemplates.ts # CRUD templates
│   │   │   │   └── useBilling.ts # Token usage metrics
│   │   │   ├── lib/             # Utilities
│   │   │   │   ├── api.ts       # Axios client with JWT interceptor
│   │   │   │   └── auth.ts      # localStorage JWT helpers
│   │   │   ├── stores/          # Zustand state stores
│   │   │   │   ├── toastStore.ts # Toast notifications manager
│   │   │   │   └── uiStore.ts   # UI state (modals, etc.)
│   │   │   └── types/           # TypeScript definitions
│   │   │       └── index.ts     # User, Source, Transformation, enums
│   │   ├── public/              # Static assets
│   │   ├── vite.config.ts       # Vite config with /api proxy + @ alias
│   │   ├── tailwind.config.ts   # TailwindCSS config (zinc/amber, dark mode)
│   │   ├── package.json         # Dependencies
│   │   └── tsconfig.json        # TypeScript config
│   │
│   └── shared/                  # Monorepo shared package (currently empty)
│
├── docs/                        # Documentation
│   ├── ARCHITECTURE.md
│   ├── PIPELINE.md
│   └── PROMPTS.md
│
├── .planning/                   # GSD analysis output
│   └── codebase/
│       ├── ARCHITECTURE.md
│       └── STRUCTURE.md
│
├── tsconfig.base.json           # Root TypeScript config (extends for packages)
├── .eslintrc.json              # Root ESLint config
├── .prettierrc                 # Prettier config
├── package.json                # Root pnpm workspaces
└── CLAUDE.md                   # Project memory
```

## Directory Purposes

**packages/api/src/routes:**
- Purpose: Fastify HTTP endpoint handlers
- Contains: Route functions that accept (fastify: FastifyInstance) and register endpoints
- Key files: `auth.ts` (register/login/me), `sources.ts` (CRUD), `transformations.ts` (GET/PATCH/regenerate), `sse.ts` (real-time)
- Pattern: Each file is a Fastify plugin exporting default async function

**packages/api/src/services/extraction:**
- Purpose: Abstract content extraction for different source types
- Contains: Factory pattern with type-specific extractors
- Key files: `ExtractorFactory.ts` (polymorphic dispatch), `YouTubeExtractor.ts`, `ArticleExtractor.ts`, `TwitterExtractor.ts`, `TextExtractor.ts`
- Pattern: All implement `IContentExtractor` interface (canHandle, extract methods)

**packages/api/src/services/llm:**
- Purpose: Language model integration with primary/fallback strategy
- Contains: Adapter pattern for pluggable LLM backends
- Key files: `LLMService.ts` (orchestration + fallback), `GroqProvider.ts` (primary), `GeminiProvider.ts` (fallback), `PromptBuilder.ts` (templates)
- Pattern: Both providers implement `ILLMProvider` interface

**packages/api/src/workers:**
- Purpose: Long-running BullMQ job processors
- Contains: Worker factory functions that listen to Redis job queues
- Key files: `extractionWorker.ts` (content extraction pipeline), `transformationWorker.ts` (LLM generation)
- Pattern: Each exports startXxxWorker() that returns Worker instance

**packages/api/prisma:**
- Purpose: Database schema and migrations
- Contains: Schema definitions, version-controlled SQL migrations
- Key files: `schema.prisma` (Postgres models), `migrations/` (timestamped folders)
- Pattern: Prisma generates client from schema; migrations are idempotent SQL

**packages/web/src/pages:**
- Purpose: Full-page components corresponding to routes
- Contains: Form logic, data fetching hooks, page-level state
- Key files: `LoginPage.tsx`, `DashboardPage.tsx`, `NewSourcePage.tsx`, `SourceDetailPage.tsx`
- Pattern: Each page uses custom hooks to fetch/mutate data via TanStack Query

**packages/web/src/hooks:**
- Purpose: Reusable React hooks wrapping TanStack Query queries/mutations
- Contains: useQuery and useMutation wrappers with caching strategies
- Key files: `useSource.ts` (polled with 2s refetch interval), `useTransformations.ts`, `useAuth.ts`
- Pattern: Export named hooks that use queryClient for cache invalidation

**packages/web/src/stores:**
- Purpose: Client-side global state (Zustand)
- Contains: Small, focused stores for non-fetched data
- Key files: `toastStore.ts` (notifications), `uiStore.ts` (modals)
- Pattern: Single Zustand create() per store; accessed via hooks

## Key File Locations

**Entry Points:**
- `packages/api/src/index.ts` — Backend startup (loads .env, calls buildServer)
- `packages/web/src/main.tsx` — Frontend startup (ReactDOM.createRoot)
- `packages/api/src/server.ts` — Server factory: registers plugins, routes, workers

**Configuration:**
- `packages/api/prisma/schema.prisma` — Database schema + enums
- `packages/web/vite.config.ts` — Vite bundler config (port 22451, /api proxy)
- `packages/web/tailwind.config.ts` — TailwindCSS (zinc-950 bg, amber-500 accent)
- `.env.example` — Required env variables template

**Core Logic:**
- `packages/api/src/services/llm/LLMService.ts` — Primary/fallback LLM orchestration
- `packages/api/src/services/extraction/ExtractorFactory.ts` — Content extraction routing
- `packages/api/src/workers/extractionWorker.ts` — Extract → Analyze pipeline
- `packages/api/src/workers/transformationWorker.ts` — LLM generation pipeline
- `packages/api/src/routes/sse.ts` — Real-time status updates

**Testing:**
- Test files follow `.test.ts` or `.spec.ts` suffix (if present; review TESTING.md for details)
- Jest/Vitest config in package-level `jest.config.js` or `vitest.config.ts`

**Frontend Data Layer:**
- `packages/web/src/lib/api.ts` — Axios client with JWT interceptor
- `packages/web/src/hooks/useSource.ts` — Source queries + mutations
- `packages/web/src/hooks/useAuth.ts` — Authentication hooks

## Naming Conventions

**Files:**
- Route files: lowercase, descriptive name (e.g., `auth.ts`, `sources.ts`)
- Service classes: PascalCase with verb prefix (e.g., `ContentAnalyzer.ts`, `LLMService.ts`)
- Extractors: PascalCase with type name (e.g., `YouTubeExtractor.ts`, `ArticleExtractor.ts`)
- Utilities: lowercase (e.g., `prisma.ts`, `redis.ts`, `logger.ts`)
- Components: PascalCase (e.g., `AppLayout.tsx`, `Spinner.tsx`, `TransformProgress.tsx`)
- Pages: PascalCase with "Page" suffix (e.g., `DashboardPage.tsx`, `NewSourcePage.tsx`)
- Hooks: camelCase with "use" prefix (e.g., `useSource`, `useAuth`, `useTransformations`)
- Stores: camelCase with "Store" suffix (e.g., `toastStore.ts`, `uiStore.ts`)

**Directories:**
- Feature/domain folders: lowercase plural (e.g., `routes/`, `services/`, `components/`, `pages/`, `hooks/`)
- Subfolder by concern: lowercase (e.g., `extraction/`, `analysis/`, `llm/`, `ui/`, `layout/`)

**TypeScript Types:**
- Interfaces: PascalCase with "I" prefix (e.g., `ILLMProvider`, `IContentExtractor`) or descriptive name (e.g., `LLMRequest`, `ExtractedContent`)
- Enums: PascalCase (e.g., `SourceStatus`, `TransformationFormat`, `Plan`)
- Types: camelCase or descriptive noun (e.g., `JwtPayload`, `ExtractionInput`)

**API Routes:**
- HTTP method + path: e.g., `POST /api/sources`, `GET /api/sources/:id`, `PATCH /api/transformations/:id`
- Naming resource by plural noun (sources, transformations, templates)

## Where to Add New Code

**New Feature:**
- Primary code: `packages/api/src/routes/{featureName}.ts` (route handler)
- Business logic: `packages/api/src/services/{featureName}/` (if complex) or inline in route
- Frontend: `packages/web/src/pages/{FeatureNamePage}.tsx` (page component) + `packages/web/src/hooks/use{FeatureName}.ts` (data hook)
- Tests: Co-locate with implementation or in dedicated `__tests__/` directory

**New Component/Module:**
- Implementation: `packages/web/src/components/{category}/{ComponentName}.tsx`
- Styling: Inline Tailwind classes (no separate CSS files)
- Tests: `packages/web/src/components/{category}/__tests__/{ComponentName}.test.tsx`

**Utilities:**
- Shared helpers: `packages/api/src/lib/{helperName}.ts` (backend) or `packages/web/src/lib/{helperName}.ts` (frontend)
- For cross-package utilities: `packages/shared/src/` (currently empty; add if needed)

**New Extractor Type:**
- Implement: `packages/api/src/services/extraction/{SourceTypeExtractor}.ts`
- Interface: Must implement `IContentExtractor` from `packages/api/src/services/extraction/types.ts`
- Register: Add to `ExtractorFactory.extractors` array in `packages/api/src/services/extraction/ExtractorFactory.ts`

**New LLM Provider:**
- Implement: `packages/api/src/services/llm/{ProviderName}Provider.ts`
- Interface: Must implement `ILLMProvider` from `packages/api/src/services/llm/types.ts`
- Register: Update `buildProvider()` switch in `packages/api/src/services/llm/LLMService.ts`

**New Route:**
- Create: `packages/api/src/routes/{resourceName}.ts` exporting default async function(fastify: FastifyInstance)
- Register: Import and call `server.register({routeModule}, { prefix: '/api/{path}' })` in `packages/api/src/server.ts`
- Auth: Add `{ preHandler: authenticate }` option if user login required

**Database Schema Change:**
- Modify: `packages/api/prisma/schema.prisma`
- Migrate: Run `pnpm exec prisma migrate dev --name {descriptionName}`
- Commit: Version-controlled SQL in `packages/api/prisma/migrations/`

## Special Directories

**packages/api/prisma/migrations/:**
- Purpose: Version-controlled database migration history
- Generated: Yes (by Prisma)
- Committed: Yes (critical for deployment consistency)
- Each folder is a timestamped migration with migration.sql + executed_steps.json

**packages/web/public/:**
- Purpose: Static assets (favicon, robots.txt, etc.)
- Generated: No
- Committed: Yes

**node_modules/ and .next/ (if any):**
- Generated: Yes (by pnpm install)
- Committed: No (in .gitignore)

---

*Structure analysis: 2025-05-07*
