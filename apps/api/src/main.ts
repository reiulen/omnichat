import { NestFactory } from '@nestjs/core'
import { ValidationPipe, VersioningType } from '@nestjs/common'
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify'
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger'
import fastifyCookie from '@fastify/cookie'
import { AppModule } from './app.module'

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({
      logger: process.env.NODE_ENV === 'development',
    }),
  )

  // @ts-ignore - TS types for FastifyPluginCallback mismatch due to NPM hoisting
  await app.register(fastifyCookie, {
    secret: process.env.JWT_SECRET || 'change-me-in-production',
  })

  app.setGlobalPrefix('v1')

  app.enableVersioning({
    type: VersioningType.URI,
  })

  app.enableCors({
    origin: [
      process.env.APP_URL ?? 'http://localhost:3001',
      process.env.ADMIN_URL ?? 'http://localhost:3002',
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,          // strip unknown fields
      forbidNonWhitelisted: true,
      transform: true,          // auto-transform to DTO class instances
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  )

  // ─── Swagger / OpenAPI Documentation ─────────────────────────
  const isDev = process.env.NODE_ENV !== 'production'
  const isStaging = process.env.NODE_ENV === 'staging'

  if (isDev || isStaging) {
    const config = new DocumentBuilder()
      .setTitle('ChatOmni API')
      .setDescription(
        `
## ChatOmni — AI Omnichannel Sales & CS Platform

API documentation untuk seluruh endpoint ChatOmni (v5.0).

### Authentication
Semua endpoint (kecuali \`/v1/auth/*\`) membutuhkan **Bearer Token** di header:
\`\`\`
Authorization: Bearer <accessToken>
\`\`\`

### Multi-Tenant
Setiap request otomatis menggunakan \`tenantId\` dari JWT payload.
Tidak perlu mengirim \`tenantId\` secara manual.

### Response Format
Semua response mengikuti format konsisten:
- **Success:** \`{ data, meta }\`
- **Error:** \`{ error: { code, message, field, requestId } }\`

### Rate Limiting
- Global: 1000 req/menit per tenant
- AI endpoints: 100 req/menit
- Auth: 10 req/menit per IP

### Links
- [Product Spec v5](../docs/PRODUCT_SPEC_V5.md)
- [Tech Stack Bible](../docs/TECH_STACK_BIBLE_v4.md)
- [Database Schema](../docs/DATABASE_SCHEMA.md)
      `.trim(),
      )
      .setVersion('5.0')
      .setContact('ChatOmni Team', 'https://app.chatomni.com', 'dev@chatomni.com')
      .setLicense('Private', '')
      .addServer(
        process.env.API_URL ?? `http://localhost:${process.env.PORT ?? '3000'}`,
        'Current Server',
      )
      .addServer('https://api.chatomni.com', 'Production')
      .addServer('https://api-staging.chatomni.com', 'Staging')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          name: 'JWT',
          description: 'Access token dari POST /v1/auth/login',
          in: 'header',
        },
        'JWT',
      )
      .addTag('Auth', 'Autentikasi & manajemen token')
      .addTag('Conversations', 'Unified inbox — percakapan omnichannel')
      .addTag('Messages', 'Pesan dalam percakapan')
      .addTag('Labels', 'Label dinamis untuk conversation & contact')
      .addTag('AI Agents', 'Konfigurasi AI agent per tenant')
      .addTag('AI', 'AI reply, intent analysis, sentiment')
      .addTag('Knowledge Base', 'Knowledge base untuk AI')
      .addTag('Products', 'Katalog produk & varian')
      .addTag('Promos', 'Promo engine (V5)')
      .addTag('Orders', 'Order lifecycle & payment')
      .addTag('Shipping', 'Cek ongkir & tracking resi')
      .addTag('Contacts', 'CRM — kontak & profil 360°')
      .addTag('Leads', 'Pipeline & kanban leads')
      .addTag('Broadcasts', 'Campaign broadcast WA')
      .addTag('Workflows', 'Workflow automation engine')
      .addTag('Analytics', 'Dashboard & laporan bisnis')
      .addTag('Channels', 'Koneksi channel (WA, IG, TikTok, dll)')
      .addTag('Integrations', 'Integrasi eksternal (Xendit, Google, dll)')
      .addTag('Branches', 'Multi-cabang')
      .addTag('Users', 'Profil user & manajemen team')
      .addTag('Billing', 'Subscription, AI credit, top-up')
      .addTag('Webhooks', 'Incoming webhooks (WA, Xendit, dll)')
      .build()

    const document = SwaggerModule.createDocument(app, config, {
      operationIdFactory: (controllerKey: string, methodKey: string) =>
        `${controllerKey}_${methodKey}`,
      deepScanRoutes: true,
    })

    SwaggerModule.setup('docs', app, document, {
      customSiteTitle: 'ChatOmni API Docs',
      customfavIcon: 'https://app.chatomni.com/favicon.ico',
      customCss: `
        .swagger-ui .topbar { background-color: #0f172a; }
        .swagger-ui .topbar-wrapper img { content: url('https://app.chatomni.com/logo.png'); }
      `,
      swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
        docExpansion: 'list',
        filter: true,
        showExtensions: true,
        tagsSorter: 'alpha',
        operationsSorter: 'alpha',
      },
      jsonDocumentUrl: 'docs/json',   // GET /docs/json → raw OpenAPI JSON
      yamlDocumentUrl: 'docs/yaml',   // GET /docs/yaml → raw OpenAPI YAML
    })
  }

  // ─── Start ─────────────────────────────────────────────────────
  const port = parseInt(process.env.PORT ?? '3000', 10)
  await app.listen(port, '0.0.0.0')

  if (process.env.NODE_ENV !== 'production') {
    console.log(`🚀 API Server: http://localhost:${port}`)
    console.log(`📚 Swagger Docs: http://localhost:${port}/docs`)
    console.log(`📄 OpenAPI JSON: http://localhost:${port}/docs/json`)
  }

  console.log(`🚀 ChatOmni API running on port ${port}`)
  console.log(`🌍 Environment: ${process.env.NODE_ENV ?? 'development'}`)
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err)
  process.exit(1)
})
