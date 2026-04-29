import type { FastifyInstance } from 'fastify'
import { z, ZodError } from 'zod'

import prisma from '../lib/prisma.js'
import { authenticate } from '../plugins/auth.js'

const updateTransformationSchema = z.object({
  content: z.string().min(1),
})

export default async function transformationsRoutes(
  fastify: FastifyInstance,
): Promise<void> {
  fastify.get<{ Params: { id: string } }>(
    '/:id',
    { preHandler: authenticate },
    async (request, reply) => {
      const transformation = await prisma.transformation.findUnique({
        where: { id: request.params.id },
        include: { source: true },
      })

      if (
        !transformation ||
        transformation.source.userId !== request.user.userId
      ) {
        return reply
          .status(404)
          .send({ error: 'Transformation not found', statusCode: 404 })
      }

      return reply.send(transformation)
    },
  )

  fastify.patch<{ Params: { id: string } }>(
    '/:id',
    { preHandler: authenticate },
    async (request, reply) => {
      let body: ReturnType<typeof updateTransformationSchema.parse>

      try {
        body = updateTransformationSchema.parse(request.body)
      } catch (err) {
        if (err instanceof ZodError) {
          return reply.status(400).send({
            error: err.errors.map((e) => e.message).join(', '),
            statusCode: 400,
          })
        }
        throw err
      }

      const existing = await prisma.transformation.findUnique({
        where: { id: request.params.id },
        include: { source: { select: { userId: true } } },
      })

      if (!existing || existing.source.userId !== request.user.userId) {
        return reply
          .status(404)
          .send({ error: 'Transformation not found', statusCode: 404 })
      }

      const updated = await prisma.transformation.update({
        where: { id: request.params.id },
        data: { content: body.content },
      })

      return reply.send(updated)
    },
  )

  fastify.post<{ Params: { id: string } }>(
    '/:id/regenerate',
    { preHandler: authenticate },
    async (request, reply) => {
      const existing = await prisma.transformation.findUnique({
        where: { id: request.params.id },
        include: { source: { select: { userId: true } } },
      })

      if (!existing || existing.source.userId !== request.user.userId) {
        return reply
          .status(404)
          .send({ error: 'Transformation not found', statusCode: 404 })
      }

      const updated = await prisma.transformation.update({
        where: { id: request.params.id },
        data: {
          status: 'QUEUED',
          content: null,
          errorMessage: null,
        },
      })

      return reply.send(updated)
    },
  )
}
