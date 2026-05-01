# ContentForge

> **Turn one piece of content into ten.**

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node](https://img.shields.io/badge/node-%3E%3D20-green.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.4-blue.svg)
![pnpm](https://img.shields.io/badge/pnpm-9-orange.svg)
![React](https://img.shields.io/badge/React-18-61dafb.svg)
![Fastify](https://img.shields.io/badge/Fastify-4-000000.svg)
![Prisma](https://img.shields.io/badge/Prisma-5-2D3748.svg)
![BullMQ](https://img.shields.io/badge/BullMQ-5-red.svg)

ContentForge transforms any piece of content — YouTube video, blog article, podcast transcript, or raw text — into five platform-ready formats simultaneously: LinkedIn posts, Twitter/X threads, newsletters, carousels, and executive summaries.

---

## Overview

[Screenshot placeholder — add a screenshot later]

Paste a URL or text. Select formats and tone. ContentForge extracts the content, analyzes the key ideas, and generates each format using LLMs — all in parallel.

---

## Features

- **5 formats at once** — LinkedIn, Twitter/X thread, Newsletter, Carousel, Summary
- **4 tone profiles** — Professional, Casual, Technical, Storytelling
- **Dual LLM providers** — Primary + automatic fallback for zero downtime
- **Async pipeline** — BullMQ workers with extraction → analysis → generation
- **Real-time progress** — Server-Sent Events with per-format status
- **Demo mode** — Try without signing up, no API key required
- **Custom templates** — Override default prompts per format
- **Usage tracking** — Token consumption by format and model
- **Dark mode** — Amber accent, zinc palette, clean typography

---

## Supported Formats

| Format | Description |
|--------|-------------|
| **LinkedIn** | Professional post with hook, takeaways, hashtags (150–250 words) |
| **Twitter/X Thread** | 10-tweet numbered thread, punchy and shareable |
| **Newsletter** | Editorial storytelling with H3 sections (350–500 words) |
| **Carousel** | 9-slide deck with cover, content, summary, and CTA slides |
| **Summary** | Executive briefing with situation, key points, bottom line |

---

## Architecture

```
React SPA (Vite)
    │
    ▼ HTTPS/SSE
Fastify API
    │
    ├── Auth routes      JWT access tokens
    ├── Sources routes   CRUD + job dispatch
    ├── Transform routes CRUD + regenerate
    ├── Templates routes Custom prompt management
    ├── Billing routes   Token usage tracking
    └── SSE routes       Real-time status stream
    │
    ▼ BullMQ (Redis)
Job Workers
    ├── Extraction worker    YouTube / Article / Twitter / Text
    ├── Analysis worker      LLM-powered content analysis
    └── Generation worker    Format + tone generation
    │
    ▼
LLM Providers
    ├── Primary provider    (configured via env)
    └── Fallback provider   (automatic on 429/503)
    │
    ▼
PostgreSQL (Prisma)
```

---

## Tech Stack

### Frontend
- React 18 + Vite 5 + TypeScript 5
- TailwindCSS 3 (dark mode, amber accent)
- TanStack Query 5 (server state + polling)
- Zustand (auth + UI state)
- React Router 6

### Backend
- Fastify 4 + TypeScript 5
- Prisma 5 (PostgreSQL)
- BullMQ 5 (job queues)
- ioredis (Redis client)
- Zod (schema validation)
- Pino (structured logging)

---

## Quick Start

### Prerequisites

- Node.js 20+
- pnpm 9+
- PostgreSQL 16+
- Redis 7+

### Local Development

```bash
# Clone and install
git clone https://github.com/your-username/contentforge
cd contentforge
pnpm install

# Configure environment
cp .env.example .env
# Edit .env with your database and API key settings

# Run database migration
cd packages/api
pnpm db:migrate

# Seed demo content (optional)
pnpm db:seed:demo

# Start development servers
cd ../..
pnpm dev
```

Open http://localhost:5173 for the frontend and http://localhost:3001/docs for the API docs.

### Docker Compose

```bash
# Start all services
docker compose up -d

# Run migrations
docker compose exec api npx prisma migrate deploy

# Seed demo data (optional)
docker compose exec api node -e "import('./dist/lib/seed-demo.js').then(m => m.seedDemoData())"
```

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `REDIS_URL` | Yes | Redis connection string |
| `JWT_SECRET` | Yes | JWT signing secret (min 32 chars) |
| `GROQ_API_KEY` | No* | Groq API key (free tier) |
| `GEMINI_API_KEY` | No* | Google Gemini API key (free tier) |
| `LLM_PRIMARY` | No | `groq` or `gemini` (default: `groq`) |
| `LLM_FALLBACK` | No | `groq`, `gemini`, or `none` (default: `gemini`) |
| `PORT` | No | API port (default: 15192) |
| `FRONTEND_URL` | No | Allowed CORS origin |

*At least one LLM API key required for content generation. Demo mode works without any key.

See [`.env.example`](.env.example) for all available options.

---

## API Documentation

Interactive API docs available at `/docs` when running the server.

### Key Endpoints

```
POST   /api/auth/register          Register new user
POST   /api/auth/login             Login, returns JWT
GET    /api/auth/me                Current user info

POST   /api/sources                Create source + dispatch pipeline
GET    /api/sources                List user's sources (paginated)
GET    /api/sources/:id            Source with all transformations
DELETE /api/sources/:id            Delete source and transformations

GET    /api/transformations/:id    Single transformation
PATCH  /api/transformations/:id    Update content (after editing)
POST   /api/transformations/:id/regenerate  Re-queue generation

GET    /api/templates              List custom templates
POST   /api/templates              Create template
DELETE /api/templates/:id          Delete template

GET    /api/billing/usage          Token usage metrics

GET    /api/demo/sources           List demo sources
GET    /api/demo/sources/:slug     Demo results (no auth)

GET    /api/sse/source/:id         Server-Sent Events stream
GET    /health                     Health check
GET    /docs                       Swagger UI
```

---

## Pipeline Details

Content goes through four stages after submission:

1. **Extraction** — Detects source type and extracts structured content
   - YouTube: transcript via youtube-transcript
   - Articles: Readability.js with Cheerio fallback
   - Twitter: oEmbed API
   - Text: passthrough

2. **Analysis** — LLM identifies main topic, key points, tone, content type

3. **Generation** — One parallel job per format, each with format-specific prompts and tone modifiers

4. **Delivery** — Results saved to database, SSE events pushed to client

See [`docs/PIPELINE.md`](docs/PIPELINE.md) for full details.

---

## Development

```bash
pnpm dev          # Start all packages in watch mode
pnpm build        # Build all packages
pnpm typecheck    # TypeScript check across all packages
pnpm lint         # ESLint across all packages
pnpm format       # Prettier format
```

---

## License

[MIT](LICENSE)
