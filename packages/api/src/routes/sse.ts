import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import IORedis from 'ioredis'

import logger from '../lib/logger.js'
import type { JwtPayload } from '../types/index.js'

async function authenticateSSE(
  request: FastifyRequest<{ Querystring: { token?: string } }>,
  reply: FastifyReply,
): Promise<void> {
  const queryToken = request.query.token
  if (queryToken && !request.headers.authorization) {
    request.headers.authorization = `Bearer ${queryToken}`
  }
  try {
    const payload = await request.jwtVerify<JwtPayload>()
    request.user = payload
  } catch {
    await reply.status(401).send({ error: 'Unauthorized', statusCode: 401 })
  }
}

export default async function sseRoutes(fastify: FastifyInstance) {
  fastify.get<{ Params: { id: string }; Querystring: { token?: string } }>(
    '/source/:id',
    { preHandler: authenticateSSE },
    async (request, reply) => {
      const sourceId = request.params.id
      const log = logger.child({ sse: 'source', sourceId, userId: request.user.userId })
      log.info('[sse] Client connected')

      reply.raw.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no',
      })

      const subscriber = new IORedis(process.env['REDIS_URL'] ?? 'redis://localhost:6379')
      await subscriber.subscribe('source:status', 'transformation:status')

      let messagesForwarded = 0
      subscriber.on('message', (channel: string, message: string) => {
        const data = JSON.parse(message) as { sourceId?: string; transformationId?: string; status?: string }
        if (data.sourceId === sourceId || data.transformationId) {
          reply.raw.write(`data: ${message}\n\n`)
          messagesForwarded++
          log.info({ channel, status: data.status, transformationId: data.transformationId }, '[sse] Forwarded event')
        }
      })

      request.raw.on('close', () => {
        log.info({ messagesForwarded }, '[sse] Client disconnected')
        void subscriber.unsubscribe()
        void subscriber.quit()
      })

      const keepAlive = setInterval(() => {
        reply.raw.write(': keep-alive\n\n')
      }, 30000)

      request.raw.on('close', () => clearInterval(keepAlive))
    },
  )
}
