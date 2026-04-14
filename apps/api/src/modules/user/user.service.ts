import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { UserSessionService, UserSession } from '../auth/user-session.service'

@Injectable()
export class UserService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sessionService: UserSessionService,
  ) {}

  async updateProfile(userId: string, data: { name?: string; avatarUrl?: string }) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data,
      include: {
        role: true,
        tenant: {
          select: { id: true, name: true, slug: true, status: true },
        },
      },
    })

    if (!user) throw new NotFoundException('User tidak ditemukan')

    const sessionData: UserSession = {
      id: user.id,
      tenantId: user.tenantId,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      isActive: user.isActive,
      role: {
        id: user.role?.id ?? '',
        name: user.role?.name ?? 'User',
        permissions: user.role?.permissions ?? [],
      },
      tenant: {
        id: user.tenant.id,
        name: user.tenant.name,
        slug: user.tenant.slug,
        status: user.tenant.status,
      },
    }
    await this.sessionService.setSession(userId, sessionData)

    return sessionData
  }

  async deactivateUser(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { isActive: false },
    })

    // 3. REVOKE Redis Session (Immediate deactivation)
    await this.sessionService.revokeSession(userId)
  }
}
