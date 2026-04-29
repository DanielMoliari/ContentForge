import { Worker, type Job } from 'bullmq'

import logger from '../lib/logger.js'
import prisma from '../lib/prisma.js'
import { getQueueConnection } from '../lib/queue.js'
import { getLLMService, PromptBuilder } from '../services/llm/index.js'

interface TransformationJobData {
  transformationId: string
  sourceId: string
  format: string
  tone: string
}

export function startTransformationWorker() {
  const worker = new Worker<TransformationJobData>(
    'transformation',
    async (job: Job<TransformationJobData>) => {
      const { transformationId, sourceId, format, tone } = job.data
      const log = logger.child({ worker: 'transformation', transformationId, format, tone })

      // 1. Marca como PROCESSING
      await prisma.transformation.update({
        where: { id: transformationId },
        data: { status: 'PROCESSING' },
      })
      await publishTransformationUpdate(transformationId, 'PROCESSING')

      try {
        // 2. Busca source com analysis
        const source = await prisma.source.findUnique({ where: { id: sourceId } })
        if (!source?.extractedContent) throw new Error('Source content not available')

        // 3. Checa limite de tokens do usuário
        const user = await prisma.user.findUnique({ where: { id: source.userId } })
        if (!user) throw new Error('User not found')
        if (user.tokensUsed >= user.tokensLimit) {
          throw new Error('Token limit exceeded')
        }

        // 4. Constrói prompt e gera
        log.info('Generating content')
        const builder = new PromptBuilder()
        const systemPrompt = builder.buildSystemPrompt(format, tone)
        const extracted = source.extractedContent as { body?: string }
        const userMessage = builder.buildUserMessage(
          source.analysis,
          extracted.body ?? '',
          format,
          tone,
        )

        const llm = getLLMService()
        const response = await llm.generate({
          messages: [{ role: 'user', content: userMessage }],
          systemPrompt,
          maxTokens: getMaxTokens(format),
          temperature: 0.7,
        })

        // 5. Salva resultado
        await prisma.transformation.update({
          where: { id: transformationId },
          data: {
            content: response.content,
            status: 'DONE',
            tokensUsed: response.inputTokens + response.outputTokens,
            model: response.model,
          },
        })

        // 6. Atualiza usage do usuário
        await prisma.user.update({
          where: { id: source.userId },
          data: { tokensUsed: { increment: response.inputTokens + response.outputTokens } },
        })

        // 7. Loga usage
        await prisma.usageLog.create({
          data: {
            userId: source.userId,
            action: `generate:${format}`,
            tokensUsed: response.inputTokens + response.outputTokens,
            model: response.model,
            metadata: { transformationId, format, tone, provider: response.provider },
          },
        })

        await publishTransformationUpdate(transformationId, 'DONE', response.content)
        log.info({ tokensUsed: response.inputTokens + response.outputTokens }, 'Transformation complete')
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Generation failed'
        log.error({ err }, 'Transformation failed')
        await prisma.transformation.update({
          where: { id: transformationId },
          data: { status: 'FAILED', errorMessage },
        })
        await publishTransformationUpdate(transformationId, 'FAILED')
        throw err
      }
    },
    { connection: getQueueConnection(), concurrency: 5 },
  )

  worker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, err }, 'Transformation job failed')
  })

  return worker
}

function getMaxTokens(format: string): number {
  const limits: Record<string, number> = {
    LINKEDIN: 500,
    TWITTER: 700,
    NEWSLETTER: 1200,
    CAROUSEL: 800,
    SUMMARY: 600,
  }
  return limits[format] ?? 600
}

async function publishTransformationUpdate(id: string, status: string, content?: string) {
  const { redis } = await import('../lib/redis.js')
  await redis.publish('transformation:status', JSON.stringify({ transformationId: id, status, content, timestamp: Date.now() }))
}
