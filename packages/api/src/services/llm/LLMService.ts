import { AnthropicProvider } from './AnthropicProvider.js'
import { GeminiProvider } from './GeminiProvider.js'
import { GroqProvider } from './GroqProvider.js'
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

function buildProvider(name: string): ILLMProvider | null {
  switch (name) {
    case 'anthropic': {
      const key = process.env['ANTHROPIC_API_KEY'] ?? ''
      return key && key !== 'your_anthropic_api_key_here' ? new AnthropicProvider(key) : null
    }
    case 'openai': {
      const key = process.env['OPENAI_API_KEY'] ?? ''
      return key && key !== 'your_openai_api_key_here' ? new OpenAIProvider(key) : null
    }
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
    const primaryName = (process.env['LLM_PRIMARY'] ?? 'anthropic').toLowerCase()
    const fallbackName = (process.env['LLM_FALLBACK'] ?? 'none').toLowerCase()

    const primary = buildProvider(primaryName)
    if (!primary) throw new Error(`LLM_PRIMARY="${primaryName}" — key missing or invalid. Check your .env.`)

    this.primary = primary
    this.fallback = fallbackName !== 'none' ? buildProvider(fallbackName) : null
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
