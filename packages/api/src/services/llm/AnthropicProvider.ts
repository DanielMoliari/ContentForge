import Anthropic from '@anthropic-ai/sdk'

import type { ILLMProvider, LLMRequest, LLMResponse } from './types.js'

export class AnthropicProvider implements ILLMProvider {
  readonly providerName = 'anthropic' as const

  private readonly client: Anthropic
  private readonly model: string
  private readonly analysisModel: string

  constructor(apiKey: string) {
    if (!apiKey) throw new Error('ANTHROPIC_API_KEY not configured')
    this.client = new Anthropic({ apiKey })
    this.model = process.env['ANTHROPIC_MODEL'] ?? 'claude-sonnet-4-5'
    this.analysisModel = process.env['ANTHROPIC_ANALYSIS_MODEL'] ?? 'claude-haiku-3-5-20251001'
  }

  async generate(request: LLMRequest): Promise<LLMResponse> {
    const messages: Anthropic.MessageParam[] = request.messages
      .filter(m => m.role !== 'system')
      .map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      }))

    const systemMessages = request.messages.filter(m => m.role === 'system')
    const systemPrompt = request.systemPrompt
      ?? (systemMessages.length > 0 ? systemMessages.map(m => m.content).join('\n') : undefined)

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: request.maxTokens ?? 1024,
      ...(request.temperature !== undefined && { temperature: request.temperature }),
      ...(systemPrompt !== undefined && { system: systemPrompt }),
      messages,
    })

    const content = response.content
      .filter((block): block is Anthropic.TextBlock => block.type === 'text')
      .map(block => block.text)
      .join('')

    return {
      content,
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
      model: response.model,
      provider: 'anthropic',
    }
  }

  async *generateStream(request: LLMRequest): AsyncGenerator<string> {
    const messages: Anthropic.MessageParam[] = request.messages
      .filter(m => m.role !== 'system')
      .map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      }))

    const systemMessages = request.messages.filter(m => m.role === 'system')
    const systemPrompt = request.systemPrompt
      ?? (systemMessages.length > 0 ? systemMessages.map(m => m.content).join('\n') : undefined)

    const stream = this.client.messages.stream({
      model: this.model,
      max_tokens: request.maxTokens ?? 1024,
      ...(request.temperature !== undefined && { temperature: request.temperature }),
      ...(systemPrompt !== undefined && { system: systemPrompt }),
      messages,
    })

    for await (const event of stream) {
      if (
        event.type === 'content_block_delta' &&
        event.delta.type === 'text_delta'
      ) {
        yield event.delta.text
      }
    }
  }

  estimateTokens(text: string): number {
    return Math.ceil(text.length / 4)
  }
}
