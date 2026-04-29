import { AnthropicProvider } from './AnthropicProvider.js'
import { OpenAIProvider } from './OpenAIProvider.js'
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

export class LLMService {
  private readonly primary: ILLMProvider
  private readonly fallback: ILLMProvider | null

  constructor() {
    const anthropicKey = process.env['ANTHROPIC_API_KEY'] ?? ''
    const openaiKey = process.env['OPENAI_API_KEY'] ?? ''

    if (anthropicKey) {
      this.primary = new AnthropicProvider(anthropicKey)
      this.fallback = openaiKey ? new OpenAIProvider(openaiKey) : null
    } else if (openaiKey) {
      this.primary = new OpenAIProvider(openaiKey)
      this.fallback = null
    } else {
      throw new Error('No LLM provider configured: set ANTHROPIC_API_KEY or OPENAI_API_KEY')
    }
  }

  async generate(request: LLMRequest): Promise<LLMResponse> {
    try {
      return await this.primary.generate(request)
    } catch (err) {
      // Only fall back on provider-side problems; propagate client errors (bad prompt, etc.)
      if (this.fallback && isRateLimitOrServiceError(err)) {
        return await this.fallback.generate(request)
      }
      throw err
    }
  }

  async *generateStream(request: LLMRequest): AsyncGenerator<string> {
    try {
      yield* this.primary.generateStream(request)
    } catch (err) {
      if (this.fallback && isRateLimitOrServiceError(err)) {
        // Restart the stream from scratch on the fallback — no partial content to stitch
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
