import { Queue, type ConnectionOptions } from 'bullmq'

// BullMQ precisa de uma connection config, não da instância diretamente
const connection: ConnectionOptions = {
  host: new URL(process.env['REDIS_URL'] ?? 'redis://localhost:6379').hostname,
  port: parseInt(new URL(process.env['REDIS_URL'] ?? 'redis://localhost:6379').port || '6379'),
}

export const extractionQueue = new Queue('extraction', { connection })
export const transformationQueue = new Queue('transformation', { connection })

export function getQueueConnection(): ConnectionOptions {
  return connection
}
