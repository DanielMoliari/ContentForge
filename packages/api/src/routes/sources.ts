import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { ZodError } from 'zod'

import logger from '../lib/logger.js'
import { extractionQueue } from '../lib/queue.js'
import prisma from '../lib/prisma.js'
import { authenticate } from '../plugins/auth.js'
import { createSourceSchema, paginationSchema } from '../schemas/source.js'

export default async function sourcesRoutes(
  fastify: FastifyInstance,
): Promise<void> {
  fastify.post(
    '/',
    { preHandler: authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      let body: ReturnType<typeof createSourceSchema.parse>

      try {
        body = createSourceSchema.parse(request.body)
      } catch (err) {
        if (err instanceof ZodError) {
          return reply.status(400).send({
            error: err.errors.map((e) => e.message).join(', '),
            statusCode: 400,
          })
        }
        throw err
      }

      const source = await prisma.source.create({
        data: {
          userId: request.user.userId,
          type: body.type,
          url: body.url ?? null,
          rawContent: body.rawContent ?? null,
          status: 'PENDING',
          transformations: {
            create: body.formats.map((format) => ({
              format,
              tone: body.tone,
              status: 'QUEUED',
            })),
          },
        },
        include: {
          transformations: true,
        },
      })

      logger.info({
        sourceId: source.id,
        userId: request.user.userId,
        type: body.type,
        url: body.url,
        formats: body.formats,
        tone: body.tone,
        transformationCount: source.transformations.length,
      }, '[sources] Source created, enqueueing extraction')

      const job = await extractionQueue.add(
        'extract',
        { sourceId: source.id },
        { attempts: 3, backoff: { type: 'exponential', delay: 1000 } },
      )

      logger.info({ sourceId: source.id, jobId: job.id }, '[sources] Extraction job enqueued')

      return reply.status(201).send(source)
    },
  )

  fastify.get(
    '/',
    { preHandler: authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      let query: ReturnType<typeof paginationSchema.parse>

      try {
        query = paginationSchema.parse(request.query)
      } catch (err) {
        if (err instanceof ZodError) {
          return reply.status(400).send({
            error: err.errors.map((e) => e.message).join(', '),
            statusCode: 400,
          })
        }
        throw err
      }

      const { page, limit } = query
      const skip = (page - 1) * limit

      const [sources, total] = await prisma.$transaction([
        prisma.source.findMany({
          where: { userId: request.user.userId },
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
          include: {
            _count: { select: { transformations: true } },
          },
        }),
        prisma.source.count({ where: { userId: request.user.userId } }),
      ])

      return reply.send({
        data: sources,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      })
    },
  )

  fastify.get<{ Params: { id: string } }>(
    '/:id',
    { preHandler: authenticate },
    async (request, reply) => {
      const source = await prisma.source.findFirst({
        where: {
          id: request.params.id,
          userId: request.user.userId,
        },
        include: {
          transformations: true,
        },
      })

      if (!source) {
        return reply
          .status(404)
          .send({ error: 'Source not found', statusCode: 404 })
      }

      return reply.send(source)
    },
  )

  fastify.delete<{ Params: { id: string } }>(
    '/:id',
    { preHandler: authenticate },
    async (request, reply) => {
      const existing = await prisma.source.findFirst({
        where: {
          id: request.params.id,
          userId: request.user.userId,
        },
        select: { id: true },
      })

      if (!existing) {
        return reply
          .status(404)
          .send({ error: 'Source not found', statusCode: 404 })
      }

      await prisma.source.delete({ where: { id: request.params.id } })

      return reply.status(204).send()
    },
  )
}
