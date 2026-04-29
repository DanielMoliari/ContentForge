import 'dotenv/config'

import { buildServer } from './server.js'

const port = parseInt(process.env['PORT'] ?? '3001', 10)
const host = process.env['HOST'] ?? '0.0.0.0'

async function start() {
  const server = await buildServer()

  try {
    await server.listen({ port, host })
  } catch (err) {
    server.log.error(err)
    process.exit(1)
  }
}

void start()
