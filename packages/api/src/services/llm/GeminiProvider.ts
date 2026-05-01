import OpenAI from 'openai'

import type { ILLMProvider, LLMRequest, LLMResponse } from './types.js'

export class GeminiProvider implements ILLMProvider {
  readonly providerName = 'gemini' as const

  private readonly client: OpenAI
  private readonly model: string

  constructor(apiKey: string) {
    if (!apiKey) throw new Error('GEMINI_API_KEY not configured')
    this.client = new OpenAI({
      apiKey,
      baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
    })
    this.model = process.env['GEMINI_MODEL'] ?? 'gemini-2.5-flash'
  }

  async generate(request: LLMRequest): Promise<LLMResponse> {
    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = []

    const systemMessages = request.messages.filter(m => m.role === 'system')
    const systemPrompt = request.systemPrompt
      ?? (systemMessages.length > 0 ? systemMessages.map(m => m.content).join('\n') : undefined)

    if (systemPrompt) messages.push({ role: 'system', content: systemPrompt })

    for (const m of request.messages) {
      if (m.role !== 'system') messages.push({ role: m.role, content: m.content })
    }

    const response = await this.client.chat.completions.create({
      model: this.model,
      max_tokens: request.maxTokens ?? 1024,
      ...(request.temperature != null && { temperature: request.temperature }),
      messages,
      stream: false,
    })

    return {
      content: response.choices[0]?.message?.content ?? '',
      inputTokens: response.usage?.prompt_tokens ?? 0,
      outputTokens: response.usage?.completion_tokens ?? 0,
      model: response.model,
      provider: 'gemini',
    }
  }

  async *generateStream(request: LLMRequest): AsyncGenerator<string> {
    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = []

    const systemMessages = request.messages.filter(m => m.role === 'system')
    const systemPrompt = request.systemPrompt
      ?? (systemMessages.length > 0 ? systemMessages.map(m => m.content).join('\n') : undefined)

    if (systemPrompt) messages.push({ role: 'system', content: systemPrompt })

    for (const m of request.messages) {
      if (m.role !== 'system') messages.push({ role: m.role, content: m.content })
    }

    const stream = await this.client.chat.completions.create({
      model: this.model,
      max_tokens: request.maxTokens ?? 1024,
      ...(request.temperature != null && { temperature: request.temperature }),
      messages,
      stream: true,
    })

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content
      if (delta) yield delta
    }
  }

  estimateTokens(text: string): number {
    return Math.ceil(text.length / 4)
  }
}
