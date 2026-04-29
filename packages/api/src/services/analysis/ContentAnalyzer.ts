import { getLLMService } from '../llm/index.js'
import type { ExtractedContent } from '../extraction/types.js'

export interface ContentAnalysis {
  mainTopic: string
  keyPoints: string[]
  detectedTone: string
  estimatedReadingTime: number
  contentType: string
  targetAudience: string
  suggestedFormats: string[]
}

export class ContentAnalyzer {
  async analyze(content: ExtractedContent): Promise<ContentAnalysis> {
    const llm = getLLMService()
    // 4000 chars is enough for signal; longer inputs just add latency and cost
    const prompt = `Analyze this content and return a JSON object with these fields:
- mainTopic: string (1 sentence)
- keyPoints: string[] (3-7 bullet points)
- detectedTone: "professional" | "casual" | "technical" | "storytelling"
- estimatedReadingTime: number (minutes)
- contentType: "tutorial" | "opinion" | "news" | "story" | "interview" | "other"
- targetAudience: string (1 sentence)
- suggestedFormats: array of formats from ["LINKEDIN","TWITTER","NEWSLETTER","CAROUSEL","SUMMARY"]

Return ONLY valid JSON, no markdown, no explanation.

Content to analyze:
${content.body.slice(0, 4000)}`

    const response = await llm.generate({
      messages: [{ role: 'user', content: prompt }],
      maxTokens: 400,
      temperature: 0.3,
    })

    try {
      return JSON.parse(response.content) as ContentAnalysis
    } catch {
      // Return a safe default if JSON parsing fails
      return {
        mainTopic: content.title ?? 'Unknown topic',
        keyPoints: [],
        detectedTone: 'professional',
        estimatedReadingTime: Math.ceil((content.metadata.wordCount ?? 0) / 200),
        contentType: 'other',
        targetAudience: 'General audience',
        suggestedFormats: ['LINKEDIN', 'SUMMARY'],
      }
    }
  }
}
