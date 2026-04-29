import fastifyCors from '@fastify/cors'
import fastifyHelmet from '@fastify/helmet'
import fastifyJwt from '@fastify/jwt'
import fastifyRateLimit from '@fastify/rate-limit'
import Fastify from 'fastify'

export async function buildServer() {
  const server = Fastify({
    logger: {
      transport:
        process.env['NODE_ENV'] === 'development'
          ? { target: 'pino-pretty', options: { colorize: true } }
          : undefined,
    },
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

  server.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }))

  return server
}
