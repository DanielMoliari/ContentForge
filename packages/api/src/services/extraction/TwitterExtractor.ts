import * as cheerio from 'cheerio'

import { ExtractionError } from './types.js'
import type { ExtractedContent, ExtractionInput, IContentExtractor } from './types.js'

export class TwitterExtractor implements IContentExtractor {
  canHandle(input: ExtractionInput): boolean {
    return input.type === 'TWITTER' ||
      !!(input.url && /twitter\.com|x\.com/.test(input.url))
  }

  async extract(input: ExtractionInput): Promise<ExtractedContent> {
    // If raw content provided (manual paste), use it directly
    if (input.rawContent?.trim()) {
      const body = input.rawContent.trim()
      return {
        body,
        metadata: {
          wordCount: body.split(/\s+/).filter(Boolean).length,
          source: 'twitter' as const,
          ...(input.url !== undefined && { originalUrl: input.url }),
        },
      }
    }

    if (!input.url) throw new ExtractionError('URL or content required', 'NO_CONTENT')

    // Try Twitter oEmbed
    try {
      const oembedUrl = `https://publish.twitter.com/oembed?url=${encodeURIComponent(input.url)}&omit_script=true`
      const response = await fetch(oembedUrl, { signal: AbortSignal.timeout(10000) })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const data = await response.json() as { html?: string; author_name?: string }
      if (data.html) {
        const $ = cheerio.load(data.html)
        const body = $('p').text().trim() || data.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
        return {
          body,
          metadata: {
            wordCount: body.split(/\s+/).filter(Boolean).length,
            source: 'twitter' as const,
            ...(data.author_name !== undefined && { author: data.author_name }),
            originalUrl: input.url,
          },
        }
      }
    } catch (err) {
      throw new ExtractionError(
        err instanceof Error ? err.message : 'Twitter fetch failed',
        'FETCH_FAILED'
      )
    }

    throw new ExtractionError('Could not extract tweet content', 'PARSE_FAILED')
  }
}
