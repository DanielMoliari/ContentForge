import { Worker, type Job } from 'bullmq'

import logger from '../lib/logger.js'
import prisma from '../lib/prisma.js'
import { getQueueConnection, transformationQueue } from '../lib/queue.js'
import { ContentAnalyzer } from '../services/analysis/index.js'
import { ExtractorFactory } from '../services/extraction/index.js'

interface ExtractionJobData {
  sourceId: string
}

export function startExtractionWorker() {
  const worker = new Worker<ExtractionJobData>(
    'extraction',
    async (job: Job<ExtractionJobData>) => {
      const { sourceId } = job.data
      const log = logger.child({ worker: 'extraction', sourceId, jobId: job.id })

      // 1. Busca source no banco
      const source = await prisma.source.findUnique({ where: { id: sourceId } })
      if (!source) throw new Error(`Source ${sourceId} not found`)

      // 2. Atualiza status para EXTRACTING
      await prisma.source.update({ where: { id: sourceId }, data: { status: 'EXTRACTING' } })
      await publishStatusUpdate(sourceId, 'EXTRACTING')

      try {
        // 3. Extrai conteúdo
        log.info({ type: source.type, url: source.url }, '[extraction] Starting extraction')
        const tExtractStart = Date.now()
        const factory = new ExtractorFactory()
        const extractionInput = {
          type: source.type as 'YOUTUBE' | 'ARTICLE' | 'TWITTER' | 'TEXT',
          ...(source.url !== null && { url: source.url }),
          ...(source.rawContent !== null && { rawContent: source.rawContent }),
        }
        const extracted = await factory.extract(extractionInput)
        const extractionMs = Date.now() - tExtractStart
        log.info({
          extractionMs,
          bodyChars: extracted.body?.length ?? 0,
          title: extracted.title,
        }, '[extraction] Content extracted')

        // 4. Salva rawContent e extractedContent
        await prisma.source.update({
          where: { id: sourceId },
          data: {
            rawContent: source.rawContent ?? extracted.body,
            extractedContent: JSON.parse(JSON.stringify(extracted)),
            status: 'ANALYZING',
          },
        })
        await publishStatusUpdate(sourceId, 'ANALYZING')

        // 5. Analisa conteúdo
        log.info('[analysis] Starting analysis')
        const tAnalysisStart = Date.now()
        const analyzer = new ContentAnalyzer()
        const analysis = await analyzer.analyze(extracted)
        const analysisMs = Date.now() - tAnalysisStart
        log.info({
          analysisMs,
          topics: Array.isArray((analysis as { topics?: unknown }).topics)
            ? ((analysis as { topics?: unknown[] }).topics ?? []).length
            : 0,
        }, '[analysis] Analysis complete')

        await prisma.source.update({
          where: { id: sourceId },
          data: {
            analysis: JSON.parse(JSON.stringify(analysis)),
            status: 'READY',
          },
        })
        await publishStatusUpdate(sourceId, 'READY')

        // 6. Dispara jobs de transformação para cada transformation pendente
        const transformations = await prisma.transformation.findMany({
          where: { sourceId, status: 'QUEUED' },
        })

        for (const t of transformations) {
          const tJob = await transformationQueue.add(
            'transform',
            {
              transformationId: t.id,
              sourceId,
              format: t.format,
              tone: t.tone,
            },
            { attempts: 3, backoff: { type: 'exponential', delay: 2000 } },
          )
          log.info({
            transformationId: t.id,
            format: t.format,
            tone: t.tone,
            jobId: tJob.id,
          }, '[extraction] Transformation job enqueued')
        }

        log.info({
          transformationCount: transformations.length,
          totalMs: Date.now() - tExtractStart,
        }, '[extraction] Pipeline stage 1 complete')
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error'
        log.error({ err }, 'Extraction failed')
        await prisma.source.update({
          where: { id: sourceId },
          data: { status: 'FAILED', errorMessage },
        })
        await publishStatusUpdate(sourceId, 'FAILED', errorMessage)
        throw err
      }
    },
    { connection: getQueueConnection(), concurrency: 3 },
  )

  worker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, err }, 'Extraction job failed')
  })

  return worker
}

async function publishStatusUpdate(sourceId: string, status: string, error?: string) {
  const { redis } = await import('../lib/redis.js')
  const subscribers = await redis.publish(
    'source:status',
    JSON.stringify({ sourceId, status, error, timestamp: Date.now() }),
  )
  logger.debug({ sourceId, status, subscribers }, '[pubsub] source:status published')
}
