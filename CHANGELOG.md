# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

## [Unreleased]

### Planned
- Refresh token rotation
- Webhook delivery for completed transformations
- Bulk export (ZIP download)
- Team workspaces with shared templates
- Usage analytics dashboard with charts

---

## [0.3.0] — 2024-01-01

### Added
- Full frontend with React + Vite + TailwindCSS Dark Amber design system
- Landing page with interactive demo (no login required)
- Dashboard with source cards, status tracking, and usage stats
- New transformation flow: URL/text input → format selection → tone selection → real-time progress
- Source detail page with per-format editors, copy, regenerate, and download
- Templates management page (create, view, delete custom prompt templates)
- Usage page with token consumption metrics and activity log
- Settings page with profile, BYO API keys, plan display
- URLInput component with automatic YouTube/Twitter/Article type detection
- FormatSelector grid with amber active state
- ToneSelector pills (Professional, Casual, Technical, Storytelling)
- TransformProgress component with polling-based real-time updates
- ContentEditor with debounced auto-save, copy, download .md, PROCESSING overlay
- CarouselPreview with slide parsing and visual card display
- React Query hooks for all API resources with optimistic updates
- Zustand store for auth state and UI preferences (theme persistence)
- Protected routes with automatic redirect to login

---

## [0.2.0] — 2024-01-01

### Added
- Complete backend API with Fastify + TypeScript
- LLM service layer: ILLMProvider interface, primary/fallback pattern
- Content extractors: YouTube (transcript), Article (Readability + Cheerio), Twitter (oEmbed), Text
- ContentAnalyzer: structured JSON analysis via LLM with safe fallback
- BullMQ pipeline: extraction queue (concurrency 3) + transformation queue (concurrency 5)
- Redis pub/sub for real-time status updates on source and transformation channels
- Server-Sent Events endpoint for client streaming
- Auth routes: register, login with JWT, current user
- Sources CRUD: create (triggers pipeline), list (paginated), get (with transformations), delete
- Transformations: get, patch (content update), regenerate
- Templates CRUD for custom prompt management
- Billing/usage endpoint with token metrics and activity log
- Demo routes: pre-cached results from Redis (no auth required)
- Swagger UI at /docs with OpenAPI 3.0 spec
- Global error handler with structured responses
- Rate limiting: 100 requests/minute per IP

### Changed
- Workers start conditionally (skipped in test environment)
- Prisma optional fields use null instead of undefined (exactOptionalPropertyTypes)

---

## [0.1.0] — 2024-01-01

### Added
- Monorepo structure with pnpm workspaces (packages/web, packages/api)
- Shared TypeScript strict configuration (tsconfig.base.json)
- ESLint + Prettier configured at root level
- TailwindCSS with dark mode, zinc/amber palette, and animation tokens
- Fastify server with CORS, Helmet, rate limiting, and JWT
- Prisma schema: User, Source, Transformation, Template, UsageLog
- Initial database migration
- Architecture documentation: PIPELINE.md, ARCHITECTURE.md, PROMPTS.md
- Visual design reference with 10 design directions (Dark Amber selected)
- MIT license

[Unreleased]: https://github.com/your-username/contentforge/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/your-username/contentforge/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/your-username/contentforge/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/your-username/contentforge/releases/tag/v0.1.0
