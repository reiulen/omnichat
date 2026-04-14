import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common'
import { PrismaClient, Prisma } from '@chatomni/database'

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name)

  constructor() {
    super({
      log: process.env.NODE_ENV === 'development'
        ? ['query', 'info', 'warn', 'error']
        : ['warn', 'error'],
    })
  }

  async onModuleInit() {
    await this.$connect()
    this.logger.log('Database connected')

    // Soft delete middleware — filter deletedAt IS NULL secara global
    this.$use(async (params: Prisma.MiddlewareParams, next: (params: Prisma.MiddlewareParams) => Promise<unknown>) => {
      const modelsWithSoftDelete = [
        'Tenant', 'User', 'Channel', 'Conversation',
        'Contact', 'Product', 'Order', 'AIAgent',
        'Pipeline', 'Lead', 'Workflow', 'Broadcast',
        'KnowledgeBase', 'Branch',
      ]

      if (modelsWithSoftDelete.includes(params.model ?? '')) {
        if (params.action === 'findUnique' || params.action === 'findFirst') {
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
          params.args.where = { ...(params.args.where || {}), deletedAt: null }
        }
        if (params.action === 'findMany') {
          if (params.args.where !== undefined) {
            params.args.where.deletedAt = null
          } else {
            params.args.where = { deletedAt: null }
          }
        }
      }

      return next(params)
    })
  }

  async onModuleDestroy() {
    await this.$disconnect()
    this.logger.log('Database disconnected')
  }
}
