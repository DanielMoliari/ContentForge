import logger from '../../lib/logger.js'
import { GeminiProvider } from './GeminiProvider.js'
import { GroqProvider } from './GroqProvider.js'
import type { ILLMProvider, LLMRequest, LLMResponse } from './types.js'

function isRateLimitOrServiceError(err: unknown): boolean {
  if (err instanceof Error) {
    const msg = err.message.toLowerCase()
    if (msg.includes('rate limit') || msg.includes('overloaded')) return true
  }
  if (typeof err === 'object' && err !== null) {
    const status = (err as Record<string, unknown>)['status']
    if (status === 429 || status === 503) return true
  }
  return false
}

function buildProvider(name: string): ILLMProvider | null {
  switch (name) {
    case 'groq': {
      const key = process.env['GROQ_API_KEY'] ?? ''
      return key ? new GroqProvider(key) : null
    }
    case 'gemini': {
      const key = process.env['GEMINI_API_KEY'] ?? ''
      return key ? new GeminiProvider(key) : null
    }
    default:
      return null
  }
}

export class LLMService {
  private readonly primary: ILLMProvider
  private readonly fallback: ILLMProvider | null

  constructor() {
    const primaryName = (process.env['LLM_PRIMARY'] ?? 'groq').toLowerCase()
    const fallbackName = (process.env['LLM_FALLBACK'] ?? 'gemini').toLowerCase()

    const primary = buildProvider(primaryName)
    if (!primary) throw new Error(`LLM_PRIMARY="${primaryName}" — key missing or invalid. Check your .env.`)

    this.primary = primary
    this.fallback = fallbackName !== 'none' ? buildProvider(fallbackName) : null
    logger.info({
      primary: this.primary.providerName,
      fallback: this.fallback?.providerName ?? 'none',
    }, '[llm] LLMService initialized')
  }

  async generate(request: LLMRequest): Promise<LLMResponse> {
    try {
      return await this.primary.generate(request)
    } catch (err) {
      if (this.fallback && isRateLimitOrServiceError(err)) {
        logger.warn({
          primary: this.primary.providerName,
          fallback: this.fallback.providerName,
          err: err instanceof Error ? err.message : err,
        }, '[llm] Primary failed with rate-limit/service error, falling back')
        return await this.fallback.generate(request)
      }
      logger.error({
        primary: this.primary.providerName,
        err: err instanceof Error ? err.message : err,
      }, '[llm] Primary failed (not retriable on fallback)')
      throw err
    }
  }

  async *generateStream(request: LLMRequest): AsyncGenerator<string> {
    try {
      yield* this.primary.generateStream(request)
    } catch (err) {
      if (this.fallback && isRateLimitOrServiceError(err)) {
        logger.warn({
          primary: this.primary.providerName,
          fallback: this.fallback.providerName,
        }, '[llm] Stream failed on primary, restarting on fallback')
        yield* this.fallback.generateStream(request)
        return
      }
      throw err
    }
  }

  estimateTokens(text: string): number {
    return this.primary.estimateTokens(text)
  }

  getProviderName(): string {
    return this.primary.providerName
  }
}

let llmServiceInstance: LLMService | null = null

export function getLLMService(): LLMService {
  if (!llmServiceInstance) {
    llmServiceInstance = new LLMService()
  }
  return llmServiceInstance
}
