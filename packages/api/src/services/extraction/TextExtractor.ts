import { ExtractionError } from './types.js'
import type { ExtractedContent, ExtractionInput, IContentExtractor } from './types.js'

export class TextExtractor implements IContentExtractor {
  canHandle(input: ExtractionInput): boolean {
    return input.type === 'TEXT'
  }

  async extract(input: ExtractionInput): Promise<ExtractedContent> {
    if (!input.rawContent?.trim()) throw new ExtractionError('No text provided', 'NO_CONTENT')
    const body = input.rawContent.trim()
    const wordCount = body.split(/\s+/).filter(Boolean).length
    return { body, metadata: { wordCount, source: 'text' } }
  }
}
