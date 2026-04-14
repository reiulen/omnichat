import { Injectable, Logger } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'

export interface CreateAuditLogDto {
  tenantId?: string
  userId?: string
  action: string
  resourceType?: string
  resourceId?: string
  oldData?: any
  newData?: any
  ipAddress?: string
  userAgent?: string
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name)

  constructor(private readonly prisma: PrismaService) {}

  async log(dto: CreateAuditLogDto) {
    try {
      await this.prisma.auditLog.create({
        data: {
          tenantId: dto.tenantId,
          userId: dto.userId,
          action: dto.action,
          resourceType: dto.resourceType,
          resourceId: dto.resourceId,
          oldData: dto.oldData,
          newData: dto.newData,
          ipAddress: dto.ipAddress,
          userAgent: dto.userAgent,
        },
      })
    } catch (err) {
      // Kita log error tapi jangan sampai menghentikan proses utama aplikasi
      this.logger.error('Failed to create audit log', err)
    }
  }
}
