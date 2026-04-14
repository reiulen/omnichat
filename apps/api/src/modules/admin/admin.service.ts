import { Injectable, UnauthorizedException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { JwtService } from '@nestjs/jwt'
import { LoginAdminDto } from './dto/admin.dto'
import { UserSessionService, AdminSession } from '../auth/user-session.service'
import * as argon2 from 'argon2'
import type { FastifyReply } from 'fastify'

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly sessionService: UserSessionService,
  ) {}

  async login(dto: LoginAdminDto, reply: FastifyReply) {
    const admin = await this.prisma.admin.findUnique({
      where: { email: dto.email },
    })

    if (!admin || !admin.isActive) {
      throw new UnauthorizedException('Kredensial tidak valid')
    }

    const isPasswordValid = await argon2.verify(admin.passwordHash, dto.password)
    if (!isPasswordValid) {
      throw new UnauthorizedException('Kredensial tidak valid')
    }

    const accessToken = this.jwtService.sign({
      sub: admin.id,
      email: admin.email,
      isAdmin: true,
      isSuperAdmin: admin.isSuperAdmin,
    })

    // Set HttpOnly Cookies
    void reply.setCookie('adminAccessToken', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: 15 * 60, // 15 menit
    })

    const sessionData: AdminSession = {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      isSuperAdmin: admin.isSuperAdmin,
      isAdmin: true,
      isActive: admin.isActive,
    }
    await this.sessionService.setAdminSession(admin.id, sessionData)

    await this.prisma.admin.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    })

    return {
      message: 'Login Admin berhasil',
      accessToken,
      user: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        isSuperAdmin: admin.isSuperAdmin,
      },
    }
  }

  async logout(adminId: string, reply: FastifyReply) {
    await this.sessionService.revokeAdminSession(adminId)
    void reply.clearCookie('adminAccessToken', { path: '/' })
    return { message: 'Logout Admin berhasil' }
  }

  async getMe(adminId: string) {
    const cached = await this.sessionService.getAdminSession(adminId)
    if (cached) return cached

    const admin = await this.prisma.admin.findUnique({
      where: { id: adminId },
      select: {
        id: true,
        email: true,
        name: true,
        isSuperAdmin: true,
        isActive: true,
        lastLoginAt: true,
      },
    })

    if (!admin) throw new UnauthorizedException('Admin tidak ditemukan')
    
    const sessionData: AdminSession = {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      isSuperAdmin: admin.isSuperAdmin,
      isAdmin: true,
      isActive: admin.isActive,
    }
    await this.sessionService.setAdminSession(admin.id, sessionData)

    return sessionData
  }
}
