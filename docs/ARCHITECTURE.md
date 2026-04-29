# ContentForge — Architecture

## System Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                          CLIENT (Browser)                           │
│                                                                     │
│   React SPA (Vite)                                                  │
│   ├── TanStack Query (server state + caching)                       │
│   ├── React Router (client routing)                                 │
│   └── WebSocket client (real-time job updates)                      │
└───────────────────────────┬─────────────────────────────────────────┘
                            │ HTTPS / WSS
                            ▼
┌─────────────────────────────────────────────────────────────────────┐
│                       API SERVER (Fastify)                          │
│                                                                     │
│   ┌─────────────┐  ┌──────────────┐  ┌────────────────────────┐   │
│   │  Auth Routes │  │Content Routes│  │  Transformation Routes │   │
│   │  /auth/*     │  │  /sources/*  │  │  /transformations/*    │   │
│   └─────────────┘  └──────────────┘  └────────────────────────┘   │
│                                                                     │
│   ┌──────────────────────────────────────────────────────────────┐  │
│   │                    Service Layer                              │  │
│   │  ContentService  │  LLMService  │  ExtractionService         │  │
│   └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
│   Prisma ORM ──────────────────────────────────── PostgreSQL       │
└──────────────────────────┬──────────────────────────────────────────┘
                           │ BullMQ (Redis)
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        JOB WORKERS                                  │
│                                                                     │
│   extraction-queue    analysis-queue    generation-queue            │
│   ┌─────────────┐     ┌─────────────┐  ┌────────────────────────┐  │
│   │ YouTube     │     │ LLM Analysis│  │ AnthropicAdapter       │  │
│   │ Article     │     │ (haiku)     │  │ OpenAIAdapter (fallbk) │  │
│   │ Twitter     │     └─────────────┘  └────────────────────────┘  │
│   │ PlainText   │                                                   │
│   └─────────────┘                                                   │
└─────────────────────────────────────────────────────────────────────┘
                           │
                           ▼
              ┌────────────────────────┐
              │   External APIs        │
              │  Anthropic Claude API  │
              │  OpenAI API            │
              │  YouTube Data API      │
              │  Twitter/X API v2      │
              └────────────────────────┘
```

---

## Content Extraction Layer

### Factory Pattern

```typescript
interface ContentExtractor {
  canHandle(input: ExtractionInput): boolean
  extract(input: ExtractionInput): Promise<ExtractedContent>
}

class ExtractorFactory {
  private extractors: ContentExtractor[] = [
    new YouTubeExtractor(),
    new TwitterExtractor(),
    new ArticleExtractor(),
    new PlainTextExtractor(),  // fallback — always returns true
  ]

  resolve(input: ExtractionInput): ContentExtractor {
    const extractor = this.extractors.find(e => e.canHandle(input))
    if (!extractor) throw new UnsupportedInputError(input)
    return extractor
  }
}
```

### Per-extractor Notes

**YouTubeExtractor**
- Detects `youtube.com/watch?v=` and `youtu.be/` URLs
- Fetches auto-generated or manual transcript via `youtube-transcript`
- Falls back to video description if no transcript available
- Stores timestamped segments for potential future chapter extraction

**ArticleExtractor**
- HTTP fetch with `got` (follows redirects, handles gzip)
- Readability.js extraction (same algo as Firefox Reader View)
- Falls back to `cheerio` raw text scrape if Readability fails
- Respects `robots.txt` (skips extraction, stores URL only)

**TwitterExtractor**
- Uses Twitter API v2 conversation endpoint
- Reconstructs thread order from reply chain
- Handles quote tweets and media descriptions
- Rate limit: 15 req/15min on free tier — queued accordingly

---

## LLM Service Layer

### Adapter Pattern

```typescript
interface LLMAdapter {
  complete(request: CompletionRequest): Promise<CompletionResponse>
  stream(request: CompletionRequest): AsyncIterable<CompletionChunk>
  estimateTokens(text: string): number
}

class LLMService {
  private primary: LLMAdapter    // AnthropicAdapter
  private fallback: LLMAdapter   // OpenAIAdapter

  async complete(request: CompletionRequest): Promise<CompletionResponse> {
    try {
      return await this.primary.complete(request)
    } catch (err) {
      if (isRateLimitError(err)) {
        return await this.fallback.complete(request)
      }
      throw err
    }
  }
}
```

### AnthropicAdapter
- Primary model: `claude-sonnet-4-5` (generation), `claude-haiku-3-5` (analysis)
- Supports streaming via SSE
- Tracks `input_tokens + output_tokens` per call → `UsageLog`

### OpenAIAdapter
- Fallback model: `gpt-4o-mini`
- Same interface as AnthropicAdapter
- Used only when Anthropic returns 429

---

## Prompt Template System

```
PromptRegistry
├── format templates (linkedin, twitter, newsletter, carousel, summary)
│   └── each has: systemPrompt, userTemplate, outputSchema
└── tone modifiers (professional, casual, technical, storytelling)
    └── appended to systemPrompt as a modifier block
```

Full templates → [PROMPTS.md](./PROMPTS.md)

---

## Rate Limiting Strategy

### Per-User Limits (enforced in API + job worker)

| Plan  | Tokens/month | Concurrent jobs |
|-------|-------------|-----------------|
| Free  | 50,000      | 1               |
| Pro   | 500,000     | 5               |
| Team  | 5,000,000   | 20              |

Checked before dispatching generation jobs:
```
tokensUsed + estimatedCost > tokensLimit → reject with 429
```

### Per-API Rate Limits (enforced in adapters)

- Anthropic: `p-limit` concurrency cap + exponential backoff on 429
- OpenAI: same strategy
- YouTube: token bucket (15 req/15min)
- Twitter: queued with minimum 1s spacing

---

## Demo Mode

```
GET /api/demo/results/:slug

1. Check Redis: demo:results:{slug}
   ├── HIT  → return cached result (TTL: 24h)
   └── MISS → 404 (demo content seeded on deploy)
```

Demo content is seeded via a one-time script (`pnpm seed:demo`) that generates results for 3–5 curated input samples and stores them in Redis. This costs LLM tokens once per deploy, not per visitor.

---

## WebSocket Events

All real-time updates flow through a single namespace per user, authenticated via JWT query param.

```
/ws?token=<jwt>

Server → Client events:
  extraction:started    { sourceId }
  extraction:done       { sourceId }
  extraction:failed     { sourceId, error }
  analysis:done         { sourceId }
  transformation:update { transformationId, format, status }
  transformation:done   { transformationId, format, content }
```

---

## Directory Structure

```
packages/api/src/
├── index.ts               # Entry point
├── server.ts              # Fastify instance + plugin registration
├── routes/
│   ├── auth.ts
│   ├── sources.ts
│   └── transformations.ts
├── services/
│   ├── extraction/
│   │   ├── ExtractorFactory.ts
│   │   ├── YouTubeExtractor.ts
│   │   ├── ArticleExtractor.ts
│   │   ├── TwitterExtractor.ts
│   │   └── PlainTextExtractor.ts
│   ├── llm/
│   │   ├── LLMService.ts
│   │   ├── AnthropicAdapter.ts
│   │   └── OpenAIAdapter.ts
│   └── prompts/
│       ├── PromptRegistry.ts
│       ├── formats/
│       └── tones/
├── workers/
│   ├── extractionWorker.ts
│   ├── analysisWorker.ts
│   └── generationWorker.ts
├── plugins/
│   ├── auth.ts
│   └── websocket.ts
├── schemas/               # Zod schemas (request/response validation)
├── lib/
│   ├── redis.ts
│   ├── queue.ts
│   └── logger.ts
└── types/
    └── index.ts
```
