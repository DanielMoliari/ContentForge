import type { FastifyInstance } from 'fastify'

import { redis } from '../lib/redis.js'

const DEMO_SOURCES = [
  { slug: 'creator-economy', title: 'The Creator Economy Shift', type: 'ARTICLE' },
  { slug: 'ai-productivity', title: 'AI Tools for Productivity', type: 'YOUTUBE' },
  { slug: 'remote-work', title: 'Remote Work Best Practices', type: 'TEXT' },
]

export default async function demoRoutes(fastify: FastifyInstance) {
  // GET /api/demo/sources — lista os demos disponíveis
  fastify.get('/sources', async (_request, reply) => {
    return reply.send({ data: DEMO_SOURCES })
  })

  // GET /api/demo/sources/:slug — retorna resultados pré-cacheados
  fastify.get<{ Params: { slug: string } }>('/sources/:slug', async (request, reply) => {
    const { slug } = request.params
    const cached = await redis.get(`demo:results:${slug}`)
    if (!cached) {
      return reply.status(404).send({ error: 'Demo not found', statusCode: 404 })
    }
    return reply.send(JSON.parse(cached) as Record<string, unknown>)
  })
}
