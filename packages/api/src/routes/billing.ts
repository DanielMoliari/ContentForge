import type { FastifyInstance } from 'fastify'

import prisma from '../lib/prisma.js'
import { authenticate } from '../plugins/auth.js'

export default async function billingRoutes(fastify: FastifyInstance) {
  fastify.get('/usage', { preHandler: authenticate }, async (request, reply) => {
    const user = await prisma.user.findUnique({
      where: { id: request.user.userId },
      select: { tokensUsed: true, tokensLimit: true, plan: true },
    })
    if (!user) return reply.status(404).send({ error: 'User not found', statusCode: 404 })

    const logs = await prisma.usageLog.findMany({
      where: { userId: request.user.userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    })

    return reply.send({
      tokensUsed: user.tokensUsed,
      tokensLimit: user.tokensLimit,
      tokensRemaining: Math.max(0, user.tokensLimit - user.tokensUsed),
      usagePercent: Math.min(100, Math.round((user.tokensUsed / user.tokensLimit) * 100)),
      plan: user.plan,
      recentLogs: logs,
    })
  })
}
