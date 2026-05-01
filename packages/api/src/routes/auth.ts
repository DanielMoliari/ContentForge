import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { ZodError } from 'zod'

import { hashPassword, verifyPassword } from '../lib/crypto.js'
import prisma from '../lib/prisma.js'
import { authenticate } from '../plugins/auth.js'
import { loginSchema, registerSchema } from '../schemas/auth.js'

export default async function authRoutes(
  fastify: FastifyInstance,
): Promise<void> {
  fastify.post(
    '/register',
    async (request: FastifyRequest, reply: FastifyReply) => {
      let body: ReturnType<typeof registerSchema.parse>

      try {
        body = registerSchema.parse(request.body)
      } catch (err) {
        if (err instanceof ZodError) {
          return reply.status(400).send({
            error: err.errors.map((e) => e.message).join(', '),
            statusCode: 400,
          })
        }
        throw err
      }

      const existing = await prisma.user.findUnique({
        where: { email: body.email },
        select: { id: true },
      })

      if (existing) {
        return reply
          .status(400)
          .send({ error: 'Email already in use', statusCode: 400 })
      }

      const passwordHash = await hashPassword(body.password)

      const user = await prisma.user.create({
        data: {
          name: body.name,
          email: body.email,
          passwordHash,
        },
        select: {
          id: true,
          email: true,
          name: true,
          plan: true,
          tokensUsed: true,
          tokensLimit: true,
        },
      })

      const token = fastify.jwt.sign({ userId: user.id, email: user.email })

      return reply.status(201).send({ token, user })
    },
  )

  fastify.post(
    '/login',
    async (request: FastifyRequest, reply: FastifyReply) => {
      let body: ReturnType<typeof loginSchema.parse>

      try {
        body = loginSchema.parse(request.body)
      } catch (err) {
        if (err instanceof ZodError) {
          return reply.status(400).send({
            error: err.errors.map((e) => e.message).join(', '),
            statusCode: 400,
          })
        }
        throw err
      }

      const user = await prisma.user.findUnique({
        where: { email: body.email },
        select: {
          id: true,
          email: true,
          name: true,
          plan: true,
          tokensUsed: true,
          tokensLimit: true,
          passwordHash: true,
        },
      })

      if (!user) {
        return reply
          .status(401)
          .send({ error: 'Invalid credentials', statusCode: 401 })
      }

      const valid = await verifyPassword(body.password, user.passwordHash)

      if (!valid) {
        return reply
          .status(401)
          .send({ error: 'Invalid credentials', statusCode: 401 })
      }

      const token = fastify.jwt.sign({ userId: user.id, email: user.email })

      const { passwordHash: _pw, ...safeUser } = user

      return reply.send({ token, user: safeUser })
    },
  )

  fastify.get(
    '/me',
    { preHandler: authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = await prisma.user.findUnique({
        where: { id: request.user.userId },
        select: {
          id: true,
          email: true,
          name: true,
          plan: true,
          tokensUsed: true,
          tokensLimit: true,
          createdAt: true,
        },
      })

      if (!user) {
        return reply.status(404).send({ error: 'User not found', statusCode: 404 })
      }

      return reply.send(user)
    },
  )
}
