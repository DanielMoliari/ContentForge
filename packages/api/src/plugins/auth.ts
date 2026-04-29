import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import fp from 'fastify-plugin'

import type { JwtPayload } from '../types/index.js'

async function authPlugin(fastify: FastifyInstance): Promise<void> {
  fastify.decorate(
    'authenticate',
    async function authenticate(
      request: FastifyRequest,
      reply: FastifyReply,
    ): Promise<void> {
      try {
        const payload = await request.jwtVerify<JwtPayload>()
        request.user = payload
      } catch {
        await reply.status(401).send({ error: 'Unauthorized', statusCode: 401 })
      }
    },
  )
}

export default fp(authPlugin, { name: 'auth' })

export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  try {
    const payload = await request.jwtVerify<JwtPayload>()
    request.user = payload
  } catch {
    await reply.status(401).send({ error: 'Unauthorized', statusCode: 401 })
  }
}
