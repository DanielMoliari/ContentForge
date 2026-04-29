import Redis from 'ioredis'

import logger from './logger.js'

const redisUrl = process.env['REDIS_URL'] ?? 'redis://localhost:6379'

const redis = new Redis(redisUrl, {
  lazyConnect: true,
  maxRetriesPerRequest: 3,
})

redis.on('connect', () => {
  logger.info({ redisUrl }, 'Redis connected')
})

redis.on('error', (err: Error) => {
  logger.error({ err }, 'Redis error')
})

redis.on('close', () => {
  logger.info('Redis connection closed')
})

export { redis }
export default redis
