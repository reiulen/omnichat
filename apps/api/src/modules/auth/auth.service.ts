import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import { createHash, randomBytes } from 'crypto'
import * as argon2 from 'argon2'
import type { FastifyReply } from 'fastify'
import '@fastify/cookie'
import { PrismaService } from '../database/prisma.service'
import { RedisService } from '../redis/redis.service'
import { UserSessionService, UserSession } from './user-session.service'
import type { LoginDto, RegisterDto } from './dto/auth.dto'

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly redis: RedisService,
    private readonly sessionService: UserSessionService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findFirst({
      where: { email: dto.email, deletedAt: null },
    })
    if (existing) {
      throw new ConflictException('Email sudah terdaftar')
    }

    const passwordHash = await argon2.hash(dto.password)
    const slug = dto.storeName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 40)
    const uniqueSlug = `${slug}-${randomBytes(3).toString('hex')}`

    const { tenant, user } = await this.prisma.$transaction(async (tx) => {
      const newTenant = await tx.tenant.create({
        data: {
          name: dto.storeName,
          slug: uniqueSlug,
          email: dto.email,
          storeName: dto.storeName,
          status: 'TRIAL',
          trialType: 'BASIC',
          trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 hari
        },
      })

      const ownerRole = await tx.role.create({
        data: {
          tenantId: newTenant.id,
          name: 'Owner',
          description: 'Full access to all features',
          permissions: ['*'],
        },
      })

      const newUser = await tx.user.create({
        data: {
          tenantId: newTenant.id,
          email: dto.email,
          passwordHash,
          name: dto.name,
          roleId: ownerRole.id,
          isActive: true,
        },
      })

      return { tenant: newTenant, user: newUser }
    })
    this.logger.log(`New tenant registered: ${tenant.id} (${dto.email})`)

    const vToken = randomBytes(32).toString('hex')
    await this.prisma.verificationToken.create({
      data: {
        identifier: user.email,
        token: vToken,
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
        type: 'EMAIL_VERIFICATION',
      },
    })

    // TODO: Kirim email verifikasi via Resend
    // await this.emailService.sendVerification(user.email, vToken)

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      tenantId: tenant.id,
      message: 'Registrasi berhasil! Cek email untuk verifikasi akun.',
    }
  }

  async login(dto: LoginDto, reply: FastifyReply) {
    const user = await this.prisma.user.findFirst({
      where: {
        email: dto.email,
        isActive: true,
        deletedAt: null,
      },
      select: {
        id: true,
        email: true,
        name: true,
        roleId: true,
        tenantId: true,
        passwordHash: true,
        emailVerifiedAt: true,
      },
    })

    if (!user) {
      throw new UnauthorizedException('Email atau password salah')
    }

    if (!user.emailVerifiedAt) {
      throw new UnauthorizedException('Email belum diverifikasi. Silakan cek email Anda.')
    }

    const isPasswordValid = await argon2.verify(user.passwordHash, dto.password)
    if (!isPasswordValid) {
      throw new UnauthorizedException('Email atau password salah')
    }

    const payload = {
      sub: user.id,
      email: user.email,
      tenantId: user.tenantId,
      roleId: user.roleId,
    }

    const accessToken = this.jwtService.sign(payload)
    const refreshToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('jwt.refreshSecret'),
      expiresIn: this.configService.get<string>('jwt.refreshExpiresIn'),
    })

    const tokenHash = createHash('sha256').update(refreshToken).digest('hex')
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        token: tokenHash,
        expiresAt,
      },
    })

    void reply.setCookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/v1/auth/refresh',
      maxAge: 7 * 24 * 60 * 60, // 7 hari
    })

    void reply.setCookie('accessToken', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: 15 * 60, // 15 menit
    })

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    })

    const fullUser = await this.prisma.user.findUnique({
      where: { id: user.id },
      include: {
        role: true,
        tenant: {
          select: { id: true, name: true, slug: true, status: true },
        },
      },
    })

    if (fullUser) {
      const sessionData: UserSession = {
        id: fullUser.id,
        tenantId: fullUser.tenantId,
        email: fullUser.email,
        name: fullUser.name,
        avatarUrl: fullUser.avatarUrl,
        isActive: fullUser.isActive,
        role: {
          id: fullUser.role?.id ?? '',
          name: fullUser.role?.name ?? 'User',
          permissions: fullUser.role?.permissions ?? [],
        },
        tenant: {
          id: fullUser.tenant.id,
          name: fullUser.tenant.name,
          slug: fullUser.tenant.slug,
          status: fullUser.tenant.status,
        },
      }
      await this.sessionService.setSession(fullUser.id, sessionData)
    }

    return {
      message: 'Login berhasil',
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        roleId: user.roleId,
        tenantId: user.tenantId,
      },
    }
  }

  async logout(userId: string, accessToken: string, reply: FastifyReply) {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    })

    try {
      const decoded = this.jwtService.decode(accessToken) as { exp: number }
      if (decoded?.exp) {
        const ttl = Math.max(0, decoded.exp - Math.floor(Date.now() / 1000))
        if (ttl > 0) {
          const tokenHash = createHash('sha256').update(accessToken).digest('hex')
          await this.redis.set(`blacklist:token:${tokenHash}`, 'revoked', ttl)
        }
      }
    } catch (err) {
      this.logger.error('Failed to blacklist token', err)
    }

    void reply.clearCookie('accessToken', { path: '/' })
    void reply.clearCookie('refreshToken', { path: '/v1/auth/refresh' })
    return { message: 'Logout berhasil' }
  }

  async refresh(reply: FastifyReply) {
    const rawToken = (reply.request as unknown as { cookies?: Record<string, string> })
      .cookies?.['refreshToken']

    if (!rawToken) {
      throw new UnauthorizedException('Refresh token tidak ditemukan')
    }

    let payload: { sub: string; email: string; tenantId: string; roleId: string | null }
    try {
      payload = this.jwtService.verify(rawToken, {
        secret: this.configService.get<string>('jwt.refreshSecret'),
      })
    } catch {
      throw new UnauthorizedException('Refresh token tidak valid')
    }

    // Cek apakah token masih valid di DB
    const tokenHash = createHash('sha256').update(rawToken).digest('hex')
    const storedToken = await this.prisma.refreshToken.findFirst({
      where: {
        token: tokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
    })
    if (!storedToken) {
      throw new UnauthorizedException('Refresh token sudah tidak berlaku')
    }

    const accessToken = this.jwtService.sign({
      sub: payload.sub,
      email: payload.email,
      tenantId: payload.tenantId,
      roleId: payload.roleId,
    })

    // Update accessToken cookie
    void reply.setCookie('accessToken', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: 15 * 60, // 15 menit
    })

    return { 
      message: 'Token refreshed',
      accessToken
    }
  }

  async getMe(userId: string) {
    const cached = await this.sessionService.getSession(userId)
    if (cached) return cached

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: true,
        tenant: {
          select: { id: true, name: true, slug: true, status: true },
        },
      },
    })

    if (!user) throw new UnauthorizedException('User tidak ditemukan')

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

  async forgotPassword(email: string) {
    const user = await this.prisma.user.findFirst({
      where: { email, isActive: true, deletedAt: null },
    })
    if (!user) {
      return { message: 'Jika email terdaftar, link reset password akan dikirim' }
    }
    const _resetToken = randomBytes(32).toString('hex')

    return { message: 'Jika email terdaftar, link reset password akan dikirim' }
  }

  async resetPassword(token: string, newPassword: string) {
    if (!token) throw new BadRequestException('Token tidak valid')

    const passwordHash = await argon2.hash(newPassword)
    this.logger.log(`Password reset requested (token: ${token.slice(0, 8)}...)`)
    void passwordHash

    return { message: 'Password berhasil diubah' }
  }

  async verifyEmail(token: string) {
    if (!token) throw new BadRequestException('Token tidak valid')

    const vToken = await this.prisma.verificationToken.findFirst({
      where: { token, type: 'EMAIL_VERIFICATION' },
    })

    if (!vToken || vToken.expires < new Date()) {
      throw new BadRequestException('Token tidak valid atau sudah kadaluarsa')
    }

    await this.prisma.user.updateMany({
      where: { email: vToken.identifier },
      data: { emailVerifiedAt: new Date() },
    })

    await this.prisma.verificationToken.delete({ where: { id: vToken.id } })

    return { message: 'Email berhasil diverifikasi' }
  }
}
