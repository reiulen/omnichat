import { Module } from '@nestjs/common'
import { APP_FILTER, APP_INTERCEPTOR, APP_GUARD } from '@nestjs/core'
import { ConfigModule } from '@nestjs/config'
import { ThrottlerModule } from '@nestjs/throttler'
import { ScheduleModule } from '@nestjs/schedule'

import { appConfig } from './config/app.config'
import { databaseConfig } from './config/database.config'
import { redisConfig } from './config/redis.config'
import { jwtConfig } from './config/jwt.config'

import { GlobalExceptionFilter } from './common/filters/global-exception.filter'
import { TransformInterceptor } from './common/interceptors/transform.interceptor'
import { AuditInterceptor } from './common/interceptors/audit.interceptor'
import { TenantGuard } from './common/guards/tenant.guard'

import { HealthController } from './health.controller'

import { AuthModule } from './modules/auth/auth.module'
import { AdminModule } from './modules/admin/admin.module'
import { TenantModule } from './modules/tenant/tenant.module'
import { UserModule } from './modules/user/user.module'
import { ChannelModule } from './modules/channel/channel.module'
import { ConversationModule } from './modules/conversation/conversation.module'
import { ContactModule } from './modules/contact/contact.module'
import { LeadModule } from './modules/lead/lead.module'
import { OrderModule } from './modules/order/order.module'
import { ProductModule } from './modules/product/product.module'
import { AIModule } from './modules/ai/ai.module'
import { AIAgentModule } from './modules/ai-agent/ai-agent.module'
import { KnowledgeBaseModule } from './modules/knowledge-base/knowledge-base.module'
import { BroadcastModule } from './modules/broadcast/broadcast.module'
import { WorkflowModule } from './modules/workflow/workflow.module'
import { AnalyticsModule } from './modules/analytics/analytics.module'
import { IntegrationModule } from './modules/integration/integration.module'
import { WebhookModule } from './modules/webhook/webhook.module'
import { BillingModule } from './modules/billing/billing.module'
import { BranchModule } from './modules/branch/branch.module'
import { LabelModule } from './modules/label/label.module'
import { StorageModule } from './modules/storage/storage.module'
import { NotificationModule } from './modules/notification/notification.module'
import { DatabaseModule } from './modules/database/database.module'
import { RedisModule } from './modules/redis/redis.module'
import { AuditModule } from './modules/audit/audit.module'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, redisConfig, jwtConfig],
      envFilePath: ['.env.local', '.env'],
      cache: true,
    }),

    ThrottlerModule.forRoot([
      {
        name: 'global',
        ttl: 60_000,  // 1 menit
        limit: 1000,
      },
      {
        name: 'ai',
        ttl: 60_000,
        limit: 100,
      },
      {
        name: 'auth',
        ttl: 60_000,
        limit: 10,
      },
    ]),

    ScheduleModule.forRoot(),

    DatabaseModule,
    RedisModule,
    StorageModule,
    AuditModule,

    AuthModule,
    AdminModule,
    TenantModule,
    UserModule,
    ChannelModule,
    ConversationModule,
    ContactModule,
    LeadModule,
    OrderModule,
    ProductModule,
    AIModule,
    AIAgentModule,
    KnowledgeBaseModule,
    BroadcastModule,
    WorkflowModule,
    AnalyticsModule,
    IntegrationModule,
    WebhookModule,
    BillingModule,
    BranchModule,
    LabelModule,
    NotificationModule,
  ],
  controllers: [HealthController],
  providers: [
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: TransformInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: AuditInterceptor,
    },
    {
      provide: APP_GUARD,
      useClass: TenantGuard,
    },
  ],
})
export class AppModule {}
