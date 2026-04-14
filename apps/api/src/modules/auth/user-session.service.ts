import { Injectable, Logger } from '@nestjs/common'
import { RedisService } from '../redis/redis.service'

export interface UserSession {
  id: string
  tenantId: string
  email: string
  name: string
  avatarUrl?: string | null
  isActive: boolean
  role: {
    id: string
    name: string
    permissions: string[]
  }
  tenant: {
    id: string
    name: string
    slug: string
    status: string
  }
}

export interface AdminSession {
  id: string
  email: string
  name: string
  isSuperAdmin: boolean
  isAdmin: boolean
  isActive: boolean
}

@Injectable()
export class UserSessionService {
  private readonly logger = new Logger(UserSessionService.name)
  private readonly PREFIX_USER = 'session:user:'
  private readonly PREFIX_ADMIN = 'session:admin:'
  private readonly DEFAULT_TTL = 24 * 60 * 60 // 24 jam

  constructor(private readonly redis: RedisService) {}

  async getSession(userId: string): Promise<UserSession | null> {
    try {
      return await this.redis.getJson<UserSession>(`${this.PREFIX_USER}${userId}`)
    } catch (err) {
      this.logger.error(`Failed to get session for user ${userId}`, err)
      return null
    }
  }

  async setSession(userId: string, session: UserSession, ttlSeconds = this.DEFAULT_TTL): Promise<void> {
    try {
      await this.redis.setJson(`${this.PREFIX_USER}${userId}`, session, ttlSeconds)
    } catch (err) {
      this.logger.error(`Failed to set session for user ${userId}`, err)
    }
  }

  async revokeSession(userId: string): Promise<void> {
    try {
      await this.redis.del(`${this.PREFIX_USER}${userId}`)
    } catch (err) {
      this.logger.error(`Failed to revoke session for user ${userId}`, err)
    }
  }

  async getAdminSession(adminId: string): Promise<AdminSession | null> {
    try {
      return await this.redis.getJson<AdminSession>(`${this.PREFIX_ADMIN}${adminId}`)
    } catch (err) {
      this.logger.error(`Failed to get session for admin ${adminId}`, err)
      return null
    }
  }

  async setAdminSession(adminId: string, session: AdminSession, ttlSeconds = this.DEFAULT_TTL): Promise<void> {
    try {
      await this.redis.setJson(`${this.PREFIX_ADMIN}${adminId}`, session, ttlSeconds)
    } catch (err) {
      this.logger.error(`Failed to set session for admin ${adminId}`, err)
    }
  }

  async revokeAdminSession(adminId: string): Promise<void> {
    try {
      await this.redis.del(`${this.PREFIX_ADMIN}${adminId}`)
    } catch (err) {
      this.logger.error(`Failed to revoke session for admin ${adminId}`, err)
    }
  }
}
