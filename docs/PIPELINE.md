# ContentForge — Content Pipeline

## Overview

Every piece of content submitted by a user goes through a four-step async pipeline. Each step runs as an independent BullMQ job, enabling retry isolation, parallel processing across users, and granular status reporting in the UI.

```
User Input
    │
    ▼
┌─────────────────────┐
│  Step 1: EXTRACTION │  ← BullMQ: extraction-queue
│  Pull raw content   │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  Step 2: ANALYSIS   │  ← BullMQ: analysis-queue
│  Understand content │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  Step 3: GENERATION │  ← BullMQ: generation-queue (one job per format)
│  LLM → each format  │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  Step 4: DELIVERY   │
│  Save, preview,     │
│  edit, export       │
└─────────────────────┘
```

---

## Step 1: Content Extraction

**Queue:** `extraction-queue`  
**Input:** `{ sourceId: string, type: SourceType, url?: string, rawText?: string }`

### Supported Input Types

| Type       | Strategy                  | Library / API                  |
|------------|---------------------------|-------------------------------|
| `youtube`  | Fetch transcript via ID   | `youtube-transcript` npm pkg  |
| `article`  | HTTP fetch + HTML parse   | `cheerio` + `@mozilla/readability` |
| `twitter`  | Twitter/X API v2          | `twitter-api-v2`              |
| `text`     | Pass-through (no-op)      | —                             |

### Extractor Factory

```
URLExtractor (interface)
    ├── YouTubeExtractor   — detects youtu.be / youtube.com URLs
    ├── ArticleExtractor   — detects generic http(s) URLs
    ├── TwitterExtractor   — detects twitter.com / x.com URLs
    └── PlainTextExtractor — fallback for raw paste
```

**Output written to:** `Source.extractedContent` (structured JSON)

```jsonc
{
  "title": "...",
  "body": "...",           // full text
  "metadata": {
    "author": "...",
    "publishedAt": "...",
    "wordCount": 1234,
    "lang": "en",
    "source": "youtube|article|twitter|text"
  },
  "segments": [           // for videos: timestamped chunks
    { "start": 0, "text": "..." }
  ]
}
```

### Error Handling
- `ExtractionError` with `code: FETCH_FAILED | PARSE_FAILED | RATE_LIMITED | UNSUPPORTED_URL`
- Failed jobs retry 3× with exponential backoff (1s → 4s → 16s)
- After max retries: `Source.status = failed`, user notified via WebSocket

---

## Step 2: Content Analysis

**Queue:** `analysis-queue`  
**Input:** `{ sourceId: string }`  
**Depends on:** Step 1 complete

Uses a lightweight LLM call (fast model, ~200 tokens) to extract structured metadata from the raw content. This avoids re-sending the full text in every generation prompt.

**Output written to:** `Source.analysis` (structured JSON)

```jsonc
{
  "mainTopic": "...",
  "keyPoints": ["...", "...", "..."],    // 3-7 bullet points
  "detectedTone": "professional|casual|technical|storytelling",
  "estimatedReadingTime": 5,
  "contentType": "tutorial|opinion|news|story|interview",
  "targetAudience": "...",
  "suggestedFormats": ["linkedin", "twitter", "newsletter"]
}
```

**Model selection:** `llama-3.1-8b-instant` (fast + cheap for analysis)

---

## Step 3: Multi-Format Generation

**Queue:** `generation-queue`  
**Concurrency:** One job per format, spawned in parallel from a parent job  
**Input:** `{ transformationId: string, sourceId: string, format: Format, tone: Tone, templateId?: string }`

### Parallelism Strategy

When a user requests "generate all formats", the parent job creates **N child jobs** (one per format) dispatched concurrently to the generation queue. Each child writes independently to `Transformation.content`.

```
generation-parent-job
    ├── job: format=linkedin   tone=professional
    ├── job: format=twitter    tone=professional
    ├── job: format=newsletter tone=professional
    ├── job: format=carousel   tone=professional
    └── job: format=summary    tone=professional
```

### Prompt Construction

```
System prompt  = base_system_prompt[format] + tone_modifiers[tone]
User message   = source.analysis (key points) + source.extractedContent.body (truncated)
```

Full prompt templates → see [PROMPTS.md](./PROMPTS.md)

### Token Budget

| Format      | Max output tokens |
|-------------|-------------------|
| LinkedIn    | 500               |
| Twitter     | 700 (10 tweets)   |
| Newsletter  | 1,200             |
| Carousel    | 800               |
| Summary     | 600               |

### Model Selection

| Tier     | Model                       | Used for                        |
|----------|-----------------------------|---------------------------------|
| Primary  | `llama-3.1-8b-instant`      | All users (free-tier, fast)     |
| Fallback | `gemini-1.5-flash`          | If Groq rate-limited            |
| Demo     | Pre-cached Redis            | Unauthenticated visitors        |

---

## Step 4: Delivery

No async job — delivery is synchronous response once generation completes.

### Features
- **Preview:** Rendered format-specific UI (LinkedIn card, tweet thread, etc.)
- **Edit:** Inline editing of generated content (saves to `Transformation.content`)
- **Copy:** One-click copy to clipboard with toast confirmation
- **Export:** Download as `.txt`, `.md`, or copy as formatted HTML
- **Regenerate:** Triggers a new Step 3 job with same or different tone

### Real-time Updates

WebSocket channel per user (`/ws/transformations/:sourceId`) pushes status events:

```jsonc
{ "type": "transformation:update", "transformationId": "...", "status": "done", "format": "linkedin" }
```

---

## Demo Mode

Unauthenticated visitors get a demo experience with **pre-computed results** stored in Redis.

- Key pattern: `demo:results:{demoSlug}` (e.g., `demo:results:techpost`)
- 3–5 curated examples covering different content types
- TTL: 24h (refreshed on deploy)
- Prevents LLM cost for unauthenticated users while still showcasing the product
