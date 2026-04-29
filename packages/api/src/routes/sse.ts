import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import IORedis from 'ioredis'

import { authenticate } from '../plugins/auth.js'

export default async function sseRoutes(fastify: FastifyInstance) {
  fastify.get<{ Params: { id: string } }>(
    '/source/:id',
    { preHandler: authenticate },
    async (request, reply) => {
      reply.raw.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no',
      })

      const subscriber = new IORedis(process.env['REDIS_URL'] ?? 'redis://localhost:6379')
      await subscriber.subscribe('source:status', 'transformation:status')

      subscriber.on('message', (_channel: string, message: string) => {
        const data = JSON.parse(message) as { sourceId?: string; transformationId?: string }
        if (data.sourceId === request.params.id || data.transformationId) {
          reply.raw.write(`data: ${message}\n\n`)
        }
      })

      request.raw.on('close', () => {
        void subscriber.unsubscribe()
        void subscriber.quit()
      })

      // Keep-alive
      const keepAlive = setInterval(() => {
        reply.raw.write(': keep-alive\n\n')
      }, 30000)

      request.raw.on('close', () => clearInterval(keepAlive))
    },
  )
}
