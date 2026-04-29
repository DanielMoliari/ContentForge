import { YoutubeTranscript } from 'youtube-transcript'

import { ExtractionError } from './types.js'
import type { ExtractedContent, ExtractionInput, IContentExtractor } from './types.js'

export class YouTubeExtractor implements IContentExtractor {
  canHandle(input: ExtractionInput): boolean {
    return input.type === 'YOUTUBE' ||
      !!(input.url && /youtube\.com|youtu\.be/.test(input.url))
  }

  private extractVideoId(url: string): string | null {
    const match = url.match(/(?:v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
    return match?.[1] ?? null
  }

  async extract(input: ExtractionInput): Promise<ExtractedContent> {
    if (!input.url) throw new ExtractionError('URL required', 'NO_CONTENT')
    const videoId = this.extractVideoId(input.url)
    if (!videoId) throw new ExtractionError('Invalid YouTube URL', 'UNSUPPORTED_URL')

    try {
      const transcript = await YoutubeTranscript.fetchTranscript(videoId)
      const segments = transcript.map(t => ({ start: t.offset, text: t.text }))
      const body = segments.map(s => s.text).join(' ')
      const wordCount = body.split(/\s+/).filter(Boolean).length
      return {
        body,
        metadata: { wordCount, source: 'youtube', originalUrl: input.url },
        segments,
      }
    } catch (err) {
      throw new ExtractionError(
        err instanceof Error ? err.message : 'Transcript fetch failed',
        'FETCH_FAILED'
      )
    }
  }
}
