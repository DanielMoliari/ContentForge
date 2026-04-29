import fastifyCors from '@fastify/cors'
import fastifyHelmet from '@fastify/helmet'
import fastifyJwt from '@fastify/jwt'
import fastifyRateLimit from '@fastify/rate-limit'
import Fastify, { type FastifyError, type FastifyReply, type FastifyRequest } from 'fastify'

import authRoutes from './routes/auth.js'
import sourcesRoutes from './routes/sources.js'
import transformationsRoutes from './routes/transformations.js'

export async function buildServer() {
  const isDev = process.env['NODE_ENV'] === 'development'
  const server = Fastify({
    logger: isDev
      ? { transport: { target: 'pino-pretty', options: { colorize: true } } }
      : true,
  })

  await server.register(fastifyHelmet)
  await server.register(fastifyCors, {
    origin: process.env['FRONTEND_URL'] ?? 'http://localhost:5173',
    credentials: true,
  })
  await server.register(fastifyRateLimit, {
    max: 100,
    timeWindow: '1 minute',
  })
  await server.register(fastifyJwt, {
    secret: process.env['JWT_SECRET'] ?? 'dev-secret-change-in-production',
  })

  server.setErrorHandler(
    (error: FastifyError, _request: FastifyRequest, reply: FastifyReply) => {
      const statusCode = error.statusCode ?? 500
      server.log.error({ err: error }, 'Unhandled error')
      void reply.status(statusCode).send({
        error: statusCode >= 500 ? 'Internal Server Error' : (error.message ?? 'An error occurred'),
        statusCode,
      })
    },
  )

  server.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }))

  await server.register(authRoutes, { prefix: '/api/auth' })
  await server.register(sourcesRoutes, { prefix: '/api/sources' })
  await server.register(transformationsRoutes, { prefix: '/api/transformations' })

  return server
}
