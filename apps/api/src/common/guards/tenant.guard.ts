import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import { createHash } from 'crypto'
import { IS_PUBLIC_KEY } from '../decorators/public.decorator'
import { IGNORE_EXPIRATION_KEY } from '../decorators/ignore-expiration.decorator'
import { SKIP_TENANT_STATUS_KEY } from '../decorators/skip-tenant-status.decorator'
import { RedisService } from '../../modules/redis/redis.service'
import { UserSessionService, AdminSession } from '../../modules/auth/user-session.service'
import { PrismaService } from '../../modules/database/prisma.service'

interface JwtPayload {
  sub: string
  email: string
  tenantId?: string
  role?: string
  isAdmin?: boolean
  iat?: number
  exp?: number
}

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private jwtService: JwtService,
    private configService: ConfigService,
    private redis: RedisService,
    private sessionService: UserSessionService,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ])

    if (isPublic) {
      return true
    }

    const request = context.switchToHttp().getRequest()
    const authHeader = request.headers['authorization']

    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Unauthorized')
    }

    const ignoreExpiration = this.reflector.getAllAndOverride<boolean>(
      IGNORE_EXPIRATION_KEY,
      [context.getHandler(), context.getClass()],
    )

    const token = authHeader.slice(7)

    const tokenHash = createHash('sha256').update(token).digest('hex')
    const isBlacklisted = await this.redis.exists(`blacklist:token:${tokenHash}`)
    if (isBlacklisted) {
      throw new UnauthorizedException('Sesi telah berakhir. Silakan login kembali.')
    }

    try {
      const payload = this.jwtService.verify<JwtPayload>(token, {
        secret: this.configService.get<string>('jwt.secret'),
        ignoreExpiration,
      })

      if (payload.isAdmin) {
        let adminSession = await this.sessionService.getAdminSession(payload.sub)
        
        if (!adminSession) {
          const admin = await this.prisma.admin.findUnique({
            where: { id: payload.sub },
          })

          if (!admin || !admin.isActive) {
            throw new UnauthorizedException('Akun Admin tidak aktif atau tidak ditemukan.')
          }

          const adminSessionData: AdminSession = {
            id: admin.id,
            email: admin.email,
            name: admin.name,
            isAdmin: true,
            isSuperAdmin: admin.isSuperAdmin,
            isActive: admin.isActive,
          }
          await this.sessionService.setAdminSession(admin.id, adminSessionData)
          adminSession = adminSessionData
        }

        request.user = adminSession
        return true
      }

      // ─── TENANT USER LOGIC ───────────────────────────────────
      let session = await this.sessionService.getSession(payload.sub)
      
      if (!session) {
        const user = await this.prisma.user.findUnique({
          where: { id: payload.sub },
          include: { 
            role: true, 
            tenant: { select: { id: true, name: true, slug: true, status: true } } 
          },
        })
        
        if (!user || !user.isActive) {
          throw new UnauthorizedException('Akun Anda telah dinonaktifkan atau tidak ditemukan.')
        }

        session = {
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
        await this.sessionService.setSession(user.id, session)
      }

      if (!session.isActive) {
        throw new UnauthorizedException('Akun Anda telah dinonaktifkan.')
      }

      const skipStatusCheck = this.reflector.getAllAndOverride<boolean>(
        SKIP_TENANT_STATUS_KEY,
        [context.getHandler(), context.getClass()],
      )

      if (!skipStatusCheck) {
        const inactiveStatuses = ['EXPIRED', 'SUSPENDED', 'CANCELLED']
        if (inactiveStatuses.includes(session.tenant.status)) {
          throw new ForbiddenException({
            message: `Akses dibatasi. Status tenant Anda saat ini adalah ${session.tenant.status}. Silakan hubungi admin atau lakukan perpanjangan langganan.`,
            error: 'TenantStatusBlocked',
            status: session.tenant.status,
          })
        }
      }

      request.user = session
      request.tenantId = session.tenantId

      return true
    } catch {
      throw new UnauthorizedException('Token tidak valid atau sudah expired')
    }
  }
}
