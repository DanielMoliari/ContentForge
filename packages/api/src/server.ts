import fastifyCors from '@fastify/cors'
import fastifyHelmet from '@fastify/helmet'
import fastifyJwt from '@fastify/jwt'
import fastifyRateLimit from '@fastify/rate-limit'
import fastifySwagger from '@fastify/swagger'
import fastifySwaggerUi from '@fastify/swagger-ui'
import Fastify, { type FastifyError, type FastifyReply, type FastifyRequest } from 'fastify'

import authRoutes from './routes/auth.js'
import billingRoutes from './routes/billing.js'
import demoRoutes from './routes/demo.js'
import sourcesRoutes from './routes/sources.js'
import sseRoutes from './routes/sse.js'
import templatesRoutes from './routes/templates.js'
import transformationsRoutes from './routes/transformations.js'

export async function buildServer() {
  const isDev = process.env['NODE_ENV'] === 'development'
  const server = Fastify({
    logger: isDev
      ? { transport: { target: 'pino-pretty', options: { colorize: true } } }
      : true,
  })

  await server.register(fastifySwagger, {
    openapi: {
      info: { title: 'ContentForge API', version: '1.0.0', description: 'Content repurposing API' },
      servers: [{ url: 'http://localhost:3001' }],
      components: {
        securitySchemes: {
          bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        },
      },
    },
  })
  await server.register(fastifySwaggerUi, { routePrefix: '/docs', uiConfig: { docExpansion: 'list' } })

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
  await server.register(demoRoutes, { prefix: '/api/demo' })
  await server.register(templatesRoutes, { prefix: '/api/templates' })
  await server.register(billingRoutes, { prefix: '/api/billing' })
  await server.register(sseRoutes, { prefix: '/api/sse' })

  if (process.env['NODE_ENV'] !== 'test') {
    const { startExtractionWorker } = await import('./workers/extractionWorker.js')
    const { startTransformationWorker } = await import('./workers/transformationWorker.js')
    startExtractionWorker()
    startTransformationWorker()
  }

  return server
}
