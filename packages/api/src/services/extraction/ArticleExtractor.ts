import * as cheerio from 'cheerio'
import { JSDOM } from 'jsdom'
import { Readability } from '@mozilla/readability'

import { ExtractionError } from './types.js'
import type { ExtractedContent, ExtractionInput, IContentExtractor } from './types.js'

export class ArticleExtractor implements IContentExtractor {
  canHandle(input: ExtractionInput): boolean {
    return input.type === 'ARTICLE' ||
      !!(input.url && /^https?:\/\//.test(input.url))
  }

  async extract(input: ExtractionInput): Promise<ExtractedContent> {
    if (!input.url) throw new ExtractionError('URL required', 'NO_CONTENT')

    let html: string
    try {
      const response = await fetch(input.url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ContentBot/1.0)' },
        signal: AbortSignal.timeout(15000),
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      html = await response.text()
    } catch (err) {
      throw new ExtractionError(
        err instanceof Error ? err.message : 'Fetch failed',
        'FETCH_FAILED'
      )
    }

    // Readability mirrors Firefox Reader View — great on article pages, silently fails on SPAs
    try {
      const dom = new JSDOM(html, { url: input.url })
      const reader = new Readability(dom.window.document)
      const article = reader.parse()
      if (article?.textContent) {
        const body = article.textContent.replace(/\s+/g, ' ').trim()
        return {
          ...(article.title && { title: article.title }),
          body,
          metadata: {
            wordCount: body.split(/\s+/).filter(Boolean).length,
            source: 'article' as const,
            originalUrl: input.url,
            ...(article.byline && { author: article.byline }),
          },
        }
      }
    } catch { /* fall through to cheerio */ }

    // Cheerio fallback strips nav/footer noise and grabs the first substantial block
    const $ = cheerio.load(html)
    $('script, style, nav, footer, header, aside').remove()
    const body = $('article, main, .content, #content, body').first().text()
      .replace(/\s+/g, ' ').trim()
    if (!body) throw new ExtractionError('Could not extract content', 'PARSE_FAILED')

    const pageTitle = $('title').text().trim()
    return {
      ...(pageTitle && { title: pageTitle }),
      body,
      metadata: {
        wordCount: body.split(/\s+/).filter(Boolean).length,
        source: 'article' as const,
        originalUrl: input.url,
      },
    }
  }
}
