import type { FastifyInstance } from 'fastify'
import { z, ZodError } from 'zod'

import prisma from '../lib/prisma.js'
import { authenticate } from '../plugins/auth.js'

const createTemplateSchema = z.object({
  name: z.string().min(1).max(100),
  format: z.enum(['LINKEDIN', 'TWITTER', 'NEWSLETTER', 'CAROUSEL', 'SUMMARY']),
  systemPrompt: z.string().min(1).max(10000),
  toneModifier: z.string().max(2000).optional(),
  isDefault: z.boolean().default(false),
})

export default async function templatesRoutes(fastify: FastifyInstance) {
  fastify.get('/', { preHandler: authenticate }, async (request, reply) => {
    const templates = await prisma.template.findMany({
      where: { userId: request.user.userId },
      orderBy: { createdAt: 'desc' },
    })
    return reply.send({ data: templates })
  })

  fastify.post('/', { preHandler: authenticate }, async (request, reply) => {
    let body: z.infer<typeof createTemplateSchema>
    try {
      body = createTemplateSchema.parse(request.body)
    } catch (err) {
      if (err instanceof ZodError) {
        return reply.status(400).send({ error: err.errors.map((e) => e.message).join(', '), statusCode: 400 })
      }
      throw err
    }
    const template = await prisma.template.create({
      data: { ...body, toneModifier: body.toneModifier ?? null, userId: request.user.userId },
    })
    return reply.status(201).send(template)
  })

  fastify.delete<{ Params: { id: string } }>('/:id', { preHandler: authenticate }, async (request, reply) => {
    const existing = await prisma.template.findFirst({
      where: { id: request.params.id, userId: request.user.userId },
    })
    if (!existing) return reply.status(404).send({ error: 'Template not found', statusCode: 404 })
    await prisma.template.delete({ where: { id: request.params.id } })
    return reply.status(204).send()
  })
}
