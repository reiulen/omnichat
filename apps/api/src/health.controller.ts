import { Controller, Get } from '@nestjs/common'
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger'
import { Public } from './common/decorators/public.decorator'
import { PrismaService } from './modules/database/prisma.service'
import { RedisService } from './modules/redis/redis.service'

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Health check — cek status semua service' })
  @ApiResponse({
    status: 200,
    description: 'Semua service OK',
    schema: {
      example: {
        status: 'ok',
        database: 'connected',
        redis: 'connected',
        version: '5.0.0',
        timestamp: '2026-04-13T10:00:00.000Z',
      },
    },
  })
  async check() {
    let dbStatus = 'connected'
    let redisStatus = 'connected'

    try {
      await this.prisma.$queryRaw`SELECT 1`
    } catch {
      dbStatus = 'error'
    }

    try {
      await this.redis.get('health:ping')
    } catch {
      redisStatus = 'error'
    }

    const status = dbStatus === 'connected' && redisStatus === 'connected' ? 'ok' : 'degraded'

    return {
      status,
      database: dbStatus,
      redis: redisStatus,
      version: '5.0.0',
      timestamp: new Date().toISOString(),
    }
  }
}
