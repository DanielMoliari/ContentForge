# ContentForge — Portfolio Integration Guide

Tudo que você precisa para registrar o ContentForge no portfólio: case study completo, textos i18n, e guia exato de screenshots.

---

## 1. CASE STUDY SLIDES

### Slide 1 — Overview

**Título:** ContentForge  
**Tagline:** Turn one piece of content into ten.

**O que é (2 frases):**
> ContentForge is a content repurposing platform that transforms any input — YouTube video, blog article, or Twitter thread — into five platform-ready formats simultaneously: LinkedIn posts, Twitter threads, newsletters, carousels, and executive summaries. It uses LLMs with customizable tone profiles and an async pipeline that processes all formats in parallel, delivering results in real time via Server-Sent Events.

**Visual sugerido:** screenshot do `SourceDetailPage` com as abas de formato e o LinkedIn post visível no editor, ou o diagrama do pipeline (Input → Extract → Analyze → Generate × 5 → Deliver).

---

### Slide 2 — Problem

**Headline:** Creators spend hours doing work machines should do.

**Body:**
- A single 45-minute podcast episode could become: 5 LinkedIn posts, a 10-tweet thread, a newsletter section, a carousel, and a summary — but most creators never publish beyond the original format.
- The bottleneck is not lack of content. It's the manual labor of reformatting: every platform has its own rules, length limits, hook style, and audience expectations.
- Existing tools are either too expensive (Lately.ai starts at $49/mo, enterprise-only), too limited (Repurpose.io focuses on video clips, not text), or too generic (a generic chatbot with a vague prompt produces mediocre results without structured format instructions).

**The gap:** no open-source, self-hostable, developer-friendly tool that produces genuinely good output — with custom prompt control, dual LLM fallback, and real-time progress feedback.

---

### Slide 3 — Reasoning (Technical Decisions)

**Headline:** Every choice was deliberate.

#### Why Fastify and not Express or NestJS?
Content repurposing is I/O-heavy: network fetches for article extraction, LLM API calls, database writes, Redis pub/sub. Fastify handles ~2× more requests per second than Express on equivalent benchmarks and has first-class TypeScript support with route-level generics. NestJS was too opinionated and added startup overhead for what is essentially a purpose-built API.

#### Why BullMQ for the pipeline?
LLM generation takes 5–30 seconds per format. Handling this synchronously would block HTTP connections and offer no retry capability. BullMQ on Redis gave: async job queues with per-job state, exponential backoff retry (essential when LLMs return 429), concurrency control per queue (extraction: 3, transformation: 5), and visibility into job lifecycle via events — all with zero additional infrastructure since Redis was already required for SSE pub/sub.

#### Why the Adapter Pattern for LLMs?
Groq and Gemini both happen to expose OpenAI-compatible APIs, but they still have different base URLs, model names, rate-limit semantics, and tokenization quirks. Abstracting both behind a single `ILLMProvider` interface means the business logic (workers, prompt builder) is decoupled from the vendor. Swapping providers, adding a new one (local Ollama, a future paid provider), or adjusting the fallback strategy requires touching exactly one file. This also enabled transparent fallback: when Groq returns 429, the request silently retries on Gemini — the user never sees an error.

#### Why demo mode with Redis cache instead of on-demand generation?
Generating demo content on every visitor request would cost real LLM tokens (~$0.01–0.03 per visit) and take 15–30 seconds — disqualifying for a first impression. Mocking the data would misrepresent quality. The solution: run the full pipeline once at deploy time with five curated inputs, store the outputs in Redis with a 7-day TTL, and serve them in under 5ms. Visitors see real LLM output quality, instantly, at zero per-visit cost.

---

### Slide 4 — Architecture

**Headline:** Async by design. Nothing blocks the user.

```
┌─────────────┐     POST /api/sources      ┌─────────────────┐
│   Browser   │ ─────────────────────────▶ │   Fastify API   │
│  React SPA  │                            │  (returns 201)  │
│             │ ◀─────────── SSE ───────── │                 │
└─────────────┘   real-time status updates └────────┬────────┘
                                                    │ enqueue
                                                    ▼
                                         ┌──────────────────────┐
                                         │  extraction-queue    │
                                         │  (BullMQ / Redis)    │
                                         └──────────┬───────────┘
                                                    │ worker picks up
                                                    ▼
                                         ┌──────────────────────┐
                                         │  Extraction Worker   │
                                         │  YouTube / Article   │
                                         │  Twitter / Text      │
                                         │                      │
                                         │  → ContentAnalyzer   │
                                         │    (Llama 8b, 0.3°)  │
                                         └──────────┬───────────┘
                                                    │ dispatch N jobs
                                                    ▼
                                         ┌──────────────────────┐
                                         │ transformation-queue │
                                         │  (5 parallel jobs)   │
                                         └──────────┬───────────┘
                                                    │
                                          ┌─────────┼─────────┐
                                          ▼         ▼         ▼
                                      LinkedIn  Twitter   Newsletter
                                      Worker    Worker    Worker
                                      (llama)   (llama)   (llama)
                                          │         │         │
                                          └────┬────┘         │
                                               │ ◀────────────┘
                                               ▼
                                         PostgreSQL + Redis pub/sub
                                               │
                                               ▼ SSE event
                                         Browser re-renders
```

**Key highlights to call out:**
- HTTP returns 201 immediately — the user is never waiting on a request
- All 5 formats generate in parallel, not sequentially
- SSE stream delivers status updates per-format as they complete
- Workers are stateless and horizontally scalable
- Failed jobs retry automatically with exponential backoff

---

### Slide 5 — Gallery

**Screenshots needed (see Section 3 for exact capture instructions):**

| # | Tela | Arquivo sugerido | O que mostrar |
|---|------|------------------|---------------|
| 1 | Landing page — hero + demo | `01-landing-hero.png` | Headline, tagline, botão CTA, demo preview abaixo da dobra |
| 2 | Landing page — demo interativa | `02-landing-demo.png` | Tabs de formato selecionadas, conteúdo demo visível no painel |
| 3 | New Source — input de URL | `03-new-source-input.png` | URLInput com URL do YouTube preenchida e badge "YouTube" detectado |
| 4 | New Source — progress em tempo real | `04-new-source-progress.png` | TransformProgress com 2-3 formatos DONE (verde) e 1-2 PROCESSING (animando) |
| 5 | Source Detail — LinkedIn gerado | `05-result-linkedin.png` | Tab LinkedIn selecionada, post completo visível no ContentEditor |
| 6 | Source Detail — Twitter thread | `06-result-twitter.png` | Tab Twitter, thread com tweets numerados (1/, 2/, 3/...) |
| 7 | Source Detail — Carousel preview | `07-result-carousel.png` | Tab Carousel com slides separados por "--- SLIDE N ---" visíveis |
| 8 | Dashboard | `08-dashboard.png` | 3-4 source cards com status READY, sem dados pessoais |
| 9 | Usage page | `09-usage-tokens.png` | Stats cards com tokens consumidos por formato, gráfico de uso |

---

### Slide 6 — Lessons Learned

**Headline:** What building this actually taught me.

#### Prompt engineering is iterative — not a one-time task
The first version of every format prompt was functional but mediocre. The LinkedIn prompt didn't specify hook style; the output opened with "I wanted to share..." every time. The Twitter prompt didn't enforce tweet length; tweets ran over 280 chars. Each prompt went through 4–6 revision cycles before producing consistently good output. The lesson: budget as much time for prompt iteration as for feature development.

#### LLM costs in production are very real — measure from day one
Even on free-tier providers (Groq + Gemini), every account has hard rate limits — requests/min, tokens/min, tokens/day. A full pipeline (5 formats + analysis) burns roughly 4–8k tokens per run, and abusive usage can exhaust the daily quota fast. The token limit system (50k FREE / 500k PRO) isn't arbitrary — it maps to how much room each tier gets inside the upstream free quota. If I'd built this without tracking, I'd have no insight into which formats are expensive, which users are outliers, or when to graduate off the free tier.

#### Demo mode is a product decision, not just a technical one
Pre-computing demo content with real LLM output and serving it from Redis was more work than mocking. But it fundamentally changes the conversion funnel: visitors see actual quality, not a placeholder. The first meaningful insight came from watching someone interact with the demo — they spent 3 minutes reading the generated LinkedIn post before signing up. Mock data would have lost that moment.

#### What I'd do differently
- **Add Playwright for article extraction:** Cheerio+Readability fails on modern SPAs. For a v2, a headless browser step for JavaScript-rendered pages would dramatically improve extraction quality — the latency cost is worth it.
- **Build a streaming UI from day one:** The infrastructure for streaming exists (async generators in the providers) but the worker currently waits for the full response. Wiring streaming all the way to the browser would make the generation feel instantaneous even before it's done.
- **Prompt versioning from the start:** As prompts evolve, there's no way to A/B test or roll back. A simple versioned prompt table in the database (with which version generated each transformation) would enable proper iteration tracking.

---

## 2. TEXTOS i18n

### Português (pt-BR)

```json
{
  "contentforge": {
    "title": "ContentForge",
    "tagline": "Transforme um conteúdo em dez.",
    "shortDesc": "Plataforma de reaproveitamento de conteúdo que transforma qualquer input — vídeo, artigo, thread — em 5 formatos prontos para publicação usando LLMs com fallback automático.",
    "longDesc": "ContentForge resolve o problema de criadores que gastam horas reformatando o mesmo conteúdo para cada plataforma. Cole uma URL ou texto, selecione os formatos e o tom de voz, e o sistema extrai o conteúdo, analisa os pontos-chave com um modelo de linguagem leve, e gera LinkedIn posts, threads, newsletters, carouseis e sumários em paralelo — com acompanhamento em tempo real via SSE.",
    "stack": [
      "TypeScript (strict)",
      "Fastify 4",
      "BullMQ + Redis",
      "Prisma + PostgreSQL",
      "Groq + Google Gemini (fallback)",
      "React 18 + Vite 5",
      "TanStack Query",
      "Server-Sent Events"
    ],
    "why": [
      {
        "decision": "Fastify ao invés de Express",
        "reason": "A API é I/O-heavy (fetches, LLMs, banco). Fastify entrega ~2× mais throughput e tem TypeScript nativo — sem overhead de NestJS."
      },
      {
        "decision": "BullMQ para o pipeline",
        "reason": "Geração de conteúdo leva 5–30s. Filas async com retry exponencial absorvem rate limits de LLM sem intervenção manual."
      },
      {
        "decision": "Adapter Pattern para LLMs",
        "reason": "Groq como provider primário (LPU, latência baixa, free-tier), Google Gemini como fallback automático (também free-tier). Trocar providers não afeta nenhum código de negócio."
      },
      {
        "decision": "Demo mode com cache Redis",
        "reason": "Output pré-computado em deploy: visitors veem qualidade real de LLM em <5ms, sem custo por visita, sem mock."
      }
    ],
    "metrics": {
      "formats": "5 formatos em paralelo",
      "tones": "4 perfis de tom de voz",
      "providers": "2 providers com fallback automático",
      "latency": "HTTP retorna imediatamente (201)"
    }
  }
}
```

---

### English (en)

```json
{
  "contentforge": {
    "title": "ContentForge",
    "tagline": "Turn one piece of content into ten.",
    "shortDesc": "A content repurposing platform that transforms any input — video, article, thread — into 5 platform-ready formats using LLMs with automatic fallback.",
    "longDesc": "ContentForge solves the problem creators face when manually reformatting the same content for every platform. Paste a URL or raw text, select formats and tone, and the system extracts the content, analyzes key points with a lightweight language model, then generates LinkedIn posts, Twitter threads, newsletters, carousels, and executive summaries in parallel — with real-time progress via Server-Sent Events.",
    "stack": [
      "TypeScript (strict)",
      "Fastify 4",
      "BullMQ + Redis",
      "Prisma + PostgreSQL",
      "Groq + Google Gemini (fallback)",
      "React 18 + Vite 5",
      "TanStack Query",
      "Server-Sent Events"
    ],
    "why": [
      {
        "decision": "Fastify over Express",
        "reason": "The API is I/O-heavy — article fetches, LLM calls, database writes. Fastify delivers ~2× the throughput and has first-class TypeScript support without NestJS overhead."
      },
      {
        "decision": "BullMQ for the pipeline",
        "reason": "LLM generation takes 5–30 seconds per format. Async job queues with exponential backoff silently absorb LLM rate limits without user-visible errors."
      },
      {
        "decision": "Adapter Pattern for LLMs",
        "reason": "Groq as primary (LPU-fast, free-tier), Google Gemini as automatic fallback (also free-tier). Swapping providers — or adding new ones — requires touching exactly one file."
      },
      {
        "decision": "Demo mode with Redis cache",
        "reason": "Pre-computed at deploy time: visitors see real LLM output quality in under 5ms, at zero per-visit cost, without mock data."
      }
    ],
    "metrics": {
      "formats": "5 formats in parallel",
      "tones": "4 tone-of-voice profiles",
      "providers": "2 LLM providers with automatic fallback",
      "latency": "HTTP responds immediately (201)"
    }
  }
}
```

---

## 3. SCREENSHOTS GUIDE

### Setup antes de capturar

```bash
# 1. Suba os serviços
docker compose up -d

# 2. Rode as migrations
docker compose exec api npx prisma migrate deploy

# 3. Popule o demo
docker compose exec api node -e "import('./dist/lib/seed-demo.js').then(m => m.seedDemoData())"

# 4. Abra o browser
open http://localhost:5173
```

**Configurações do browser:**
- Resolução da janela: **1280 × 720** (exato — não "aproximado")
- Zoom: **100%**
- Dark mode: **ativado** (o app é dark-only, não precisa forçar)
- DevTools: **fechado**
- Extensões: **desativadas** (evitar badges e popups)
- Dados demo: **visíveis** em todas as telas de resultado

---

### Screenshot 1 — Landing Hero

**Arquivo:** `01-landing-hero.png`  
**URL:** `http://localhost:5173/`  
**Scroll:** topo da página (0px)

O que deve estar visível:
- Headline principal ("Turn one piece of content into ten" ou equivalente)
- Subheadline com a proposta de valor
- Botão "Get Started" ou "Try Free"
- Barra de navegação no topo
- Início da seção de features abaixo da dobra (parcialmente visível)

O que não deve aparecer:
- Nenhum dado pessoal
- Nenhum erro de console visível no layout
- Extensões de browser (ad blockers, etc.)

---

### Screenshot 2 — Landing Demo Interativa

**Arquivo:** `02-landing-demo.png`  
**URL:** `http://localhost:5173/`  
**Scroll:** até a seção de demo (aproximadamente 800–1200px)

O que deve estar visível:
- Tabs de formato (LinkedIn, Twitter, Newsletter, Carousel, Summary)
- Tab **LinkedIn** selecionada (ou a que tiver melhor conteúdo visível)
- Conteúdo demo real aparecendo no painel direito/inferior
- Título do demo source visível (ex: "The Future of Remote Work")

Preparação:
```
1. Role a página até a seção demo
2. Clique na tab "LinkedIn" para selecionar
3. Aguarde o conteúdo carregar (vem do Redis, é instantâneo)
4. Captura
```

---

### Screenshot 3 — New Source: Input de URL

**Arquivo:** `03-new-source-input.png`  
**URL:** `http://localhost:5173/new`  
**Estado:** URL preenchida, formato selecionado, antes de submeter

O que deve estar visível:
- Campo de URL com uma URL do YouTube preenchida:
  `https://www.youtube.com/watch?v=dQw4w9WgXcQ`
- Badge de detecção automática de tipo: **"YouTube"** (em amber/amarelo)
- Pelo menos 3 formato selecionados (LinkedIn, Twitter, Newsletter em destaque)
- Tom selecionado (ex: "Professional" ativo)
- Botão "Generate" ou "Create" visível

Preparação:
```
1. Faça login ou registre uma conta de teste
2. Navegue para /new
3. Cole a URL do YouTube no campo
4. Aguarde o badge "YouTube" aparecer
5. Clique em LinkedIn, Twitter e Newsletter nos format toggles
6. Selecione "Professional" como tom
7. Captura ANTES de clicar em Generate
```

---

### Screenshot 4 — New Source: Progress Real-Time

**Arquivo:** `04-new-source-progress.png`  
**URL:** `http://localhost:5173/new` (após submit) ou `/source/:id`  
**Estado:** pipeline em andamento — pelo menos 2 formatos DONE, 1 PROCESSING

O que deve estar visível:
- Lista de formatos com status individual
- **LinkedIn:** ✅ DONE (verde)
- **Twitter:** ✅ DONE (verde)
- **Newsletter:** 🔄 PROCESSING (animação de loading)
- Barra de progresso geral (se existir)
- Indicador de "Analyzing content..." ou "Generating..." no topo

Preparação:
```
1. Submeta uma URL de texto curto (não YouTube — extração é mais rápida):
   Use /new com type TEXT e um parágrafo curto colado
2. Abra DevTools → Network → filtre "sse"
3. Clique em Generate
4. Fique de olho no TransformProgress — capture quando estiver "em meio ao processo"
   (2 done, 1-2 processing)
DICA: Com texto curto, você tem ~3-5 segundos de janela. Deixe a tela no /new
e capture assim que os primeiros formatos ficarem verdes.
```

---

### Screenshot 5 — Source Detail: LinkedIn Post

**Arquivo:** `05-result-linkedin.png`  
**URL:** `http://localhost:5173/source/:id`  
**Estado:** tab LinkedIn selecionada, conteúdo completo visível

O que deve estar visível:
- Tabs de formato no topo (LinkedIn **ativo**)
- Post LinkedIn completo no ContentEditor
- O post deve ter: hook na primeira linha, parágrafos curtos, hashtags no final
- Botões de ação visíveis: Copy, Download, Edit
- Sem dados pessoais de usuário visíveis
- Tom selecionado indicado (se houver UI para isso)

Preparação:
```
1. Use um source que já processou completamente (status READY)
2. Prefira usar os dados demo se o endpoint /source/:id aceitar demo slugs
3. Clique na tab "LinkedIn"
4. Aguarde o conteúdo renderizar no editor
5. Garanta que o post completo está visível (role um pouco se necessário)
6. Captura
```

Conteúdo demo para usar (se precisar criar manualmente):
```
Remote work isn't the future — it's already happening.

After analyzing 500+ distributed teams, here are the 5 patterns
that separate thriving remote companies from struggling ones:

1. Async-first communication...
[continua]

#remotework #futureofwork #management
```

---

### Screenshot 6 — Source Detail: Twitter Thread

**Arquivo:** `06-result-twitter.png`  
**URL:** `http://localhost:5173/source/:id`  
**Estado:** tab Twitter selecionada

O que deve estar visível:
- Tab Twitter **ativa**
- Thread com tweets numerados: `1/`, `2/`, `3/`...
- Pelo menos 4–5 tweets visíveis sem scroll
- Estrutura clara: hook no 1/, corpo nos 2–8/, summary no 9/, CTA no 10/
- Fonte monoespaçada ou card style se o componente renderizar assim

---

### Screenshot 7 — Source Detail: Carousel

**Arquivo:** `07-result-carousel.png`  
**URL:** `http://localhost:5173/source/:id`  
**Estado:** tab Carousel selecionada, CarouselPreview ativo

O que deve estar visível:
- Tab Carousel **ativa**
- Slides separados visualmente (se o CarouselPreview renderizar cards)
- Pelo menos Slide 1 (cover) e Slide 2 visíveis
- Títulos dos slides em destaque
- "--- SLIDE N ---" como separador se renderizar em plain text

---

### Screenshot 8 — Dashboard

**Arquivo:** `08-dashboard.png`  
**URL:** `http://localhost:5173/dashboard`

O que deve estar visível:
- 3–4 source cards com títulos variados
- Status badge READY (verde) em pelo menos 2 cards
- Data de criação nos cards
- Contador de tokens no sidebar (se existir)
- Sidebar com nav items visíveis (Dashboard, New, Templates, Usage, Settings)
- Email do usuário no rodapé do sidebar — **substituir por `demo@contentforge.dev`**

Preparação:
```
1. Crie uma conta com email "demo@contentforge.dev"
2. Processe 3-4 sources com títulos descritivos:
   - "The Future of Remote Work"
   - "Building Async APIs with Node.js"
   - "10 Lessons from 2 Years of Freelancing"
3. Aguarde todos ficarem READY
4. Captura o dashboard
```

---

### Screenshot 9 — Usage Page

**Arquivo:** `09-usage-tokens.png`  
**URL:** `http://localhost:5173/usage`

O que deve estar visível:
- Cards de stats no topo: total tokens used, requests, most used format
- Tabela de usage log com entradas recentes
- Colunas: Action, Tokens, Model, Date
- Dados visíveis: `generate:LINKEDIN`, `generate:TWITTER`, etc.
- Modelo visível: `llama-3.1-8b-instant` ou `gemini-1.5-flash`

---

### Checklist Final antes de publicar

```
[ ] Todas as 9 screenshots capturadas em 1280×720
[ ] Nenhuma screenshot tem dados pessoais reais
[ ] Dark mode ativo em todas
[ ] Nenhuma extensão de browser visível
[ ] DevTools fechado em todas
[ ] Conteúdo demo visível nas telas de resultado (não telas em branco)
[ ] Email do usuário: demo@contentforge.dev em todas
[ ] Nomes de arquivos seguem o padrão: 0N-nome-descritivo.png
[ ] Screenshots salvas em: docs/screenshots/ (criar a pasta)
[ ] Resolução verificada: 1280×720 (use Preview.app → Tools → Adjust Size para confirmar)
```

---

## Notas para o Portfólio

**Repositório:** github.com/seu-usuario/contentforge  
**Demo live:** (quando deployar — Railway, Fly.io ou Render)  
**Tech badge order sugerida:**
TypeScript → Fastify → BullMQ → Redis → Prisma → PostgreSQL → React → Vite → Groq API → Google Gemini API

**Tags para SEO do portfólio:**
`content automation`, `LLM pipeline`, `async job queue`, `BullMQ`, `Fastify`, `TypeScript`, `prompt engineering`, `SSE`, `content repurposing`

**Tipo de projeto para categorização:**
Full-stack · Developer Tool · AI/LLM Integration · Open Source
