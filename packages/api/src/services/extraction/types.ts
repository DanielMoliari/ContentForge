export interface ExtractionInput {
  type: 'YOUTUBE' | 'ARTICLE' | 'TWITTER' | 'TEXT'
  url?: string
  rawContent?: string
}

export interface ContentSegment { start?: number; text: string }

export interface ExtractedContent {
  title?: string
  body: string
  metadata: {
    author?: string
    publishedAt?: string
    wordCount: number
    lang?: string
    source: 'youtube' | 'article' | 'twitter' | 'text'
    originalUrl?: string
  }
  segments?: ContentSegment[]
}

export interface IContentExtractor {
  canHandle(input: ExtractionInput): boolean
  extract(input: ExtractionInput): Promise<ExtractedContent>
}

export class ExtractionError extends Error {
  constructor(
    message: string,
    public readonly code: 'FETCH_FAILED' | 'PARSE_FAILED' | 'RATE_LIMITED' | 'UNSUPPORTED_URL' | 'NO_CONTENT'
  ) { super(message); this.name = 'ExtractionError' }
}
