export interface LLMMessage { role: 'user' | 'assistant' | 'system'; content: string }

export interface LLMRequest {
  messages: LLMMessage[]
  systemPrompt?: string
  maxTokens?: number
  temperature?: number
  stream?: boolean
}

export interface LLMResponse {
  content: string
  inputTokens: number
  outputTokens: number
  model: string
  provider: 'anthropic' | 'openai' | 'groq' | 'gemini'
}

export interface ILLMProvider {
  generate(request: LLMRequest): Promise<LLMResponse>
  generateStream(request: LLMRequest): AsyncGenerator<string>
  estimateTokens(text: string): number
  readonly providerName: 'anthropic' | 'openai' | 'groq' | 'gemini'
}
