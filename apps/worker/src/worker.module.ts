import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { BullModule } from '@nestjs/bullmq'

/**
 * WorkerModule — Background job processors (BullMQ)
 *
 * Queues (per TECH_STACK_BIBLE):
 *   ai-reply        → proses AI response (priority queue)
 *   broadcast       → kirim broadcast WA (rate limited)
 *   follow-up       → follow-up automation
 *   notification    → push/WA/email notifications
 *   webhook-process → proses incoming webhook
 *   report-generate → generate laporan berat
 *   order-tracking  → cek status resi periodik
 *   workflow        → eksekusi workflow
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),

    // BullMQ — semua queue
    BullModule.forRoot({
      connection: {
        url: process.env.REDIS_URL ?? 'redis://localhost:6379',
      },
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
        removeOnComplete: 100,  // simpan 100 job terakhir yang sukses
        removeOnFail: 50,       // simpan 50 failed jobs
      },
    }),

    BullModule.registerQueue(
      { name: 'ai-reply' },
      { name: 'broadcast' },
      { name: 'follow-up' },
      { name: 'notification' },
      { name: 'webhook-process' },
      { name: 'report-generate' },
      { name: 'order-tracking' },
      { name: 'workflow' },
    ),

    // TODO: import processors saat diimplementasikan
    // AIReplyProcessorModule,
    // BroadcastProcessorModule,
    // WorkflowProcessorModule,
    // NotificationProcessorModule,
  ],
})
export class WorkerModule {}
