import { ArticleExtractor } from './ArticleExtractor.js'
import { TextExtractor } from './TextExtractor.js'
import { TwitterExtractor } from './TwitterExtractor.js'
import { ExtractionError } from './types.js'
import type { ExtractedContent, ExtractionInput, IContentExtractor } from './types.js'
import { YouTubeExtractor } from './YouTubeExtractor.js'

export class ExtractorFactory {
  private readonly extractors: IContentExtractor[] = [
    new YouTubeExtractor(),
    new TwitterExtractor(),
    new ArticleExtractor(),
    new TextExtractor(), // fallback — always last
  ]

  resolve(input: ExtractionInput): IContentExtractor {
    const extractor = this.extractors.find(e => e.canHandle(input))
    if (!extractor) throw new ExtractionError('No extractor found', 'UNSUPPORTED_URL')
    return extractor
  }

  async extract(input: ExtractionInput): Promise<ExtractedContent> {
    return this.resolve(input).extract(input)
  }
}
