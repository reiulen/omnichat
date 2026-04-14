import { NestFactory } from '@nestjs/core'
import { Logger } from '@nestjs/common'
import { WorkerModule } from './worker.module'

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(WorkerModule, {
    logger: ['log', 'warn', 'error'],
  })

  const logger = new Logger('Worker')
  logger.log('🔧 ChatOmni Worker started')
  logger.log(`📋 Queues: ai-reply, broadcast, follow-up, notification, webhook-process, report-generate, order-tracking, workflow`)
  logger.log(`🌍 Environment: ${process.env.NODE_ENV ?? 'development'}`)

  // Graceful shutdown
  process.on('SIGTERM', async () => {
    logger.log('SIGTERM received — shutting down gracefully...')
    await app.close()
    process.exit(0)
  })

  process.on('SIGINT', async () => {
    logger.log('SIGINT received — shutting down gracefully...')
    await app.close()
    process.exit(0)
  })
}

bootstrap().catch((err) => {
  console.error('Worker failed to start:', err)
  process.exit(1)
})
