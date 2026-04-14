import { Injectable, OnModuleInit, OnModuleDestroy, Logger, Inject } from '@nestjs/common'
import Redis from 'ioredis'

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name)
  private client!: Redis

  constructor(@Inject('REDIS_OPTIONS') private readonly options: { url: string }) {}

  onModuleInit() {
    this.client = new Redis(this.options.url, {
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => Math.min(times * 50, 2000),
      lazyConnect: false,
    })

    this.client.on('connect', () => this.logger.log('Redis connected'))
    this.client.on('error', (err) => this.logger.error('Redis error', err))
  }

  async onModuleDestroy() {
    await this.client.quit()
    this.logger.log('Redis disconnected')
  }

  /** Get raw Redis client for advanced usage */
  getClient(): Redis {
    return this.client
  }

  async get(key: string): Promise<string | null> {
    return this.client.get(key)
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds !== undefined) {
      await this.client.setex(key, ttlSeconds, value)
    } else {
      await this.client.set(key, value)
    }
  }

  async del(key: string): Promise<void> {
    await this.client.del(key)
  }

  async getJson<T>(key: string): Promise<T | null> {
    const raw = await this.client.get(key)
    if (!raw) return null
    try {
      return JSON.parse(raw) as T
    } catch {
      return null
    }
  }

  async setJson<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    const raw = JSON.stringify(value)
    await this.set(key, raw, ttlSeconds)
  }

  async incr(key: string): Promise<number> {
    return this.client.incr(key)
  }

  async expire(key: string, ttlSeconds: number): Promise<void> {
    await this.client.expire(key, ttlSeconds)
  }

  async exists(key: string): Promise<boolean> {
    const count = await this.client.exists(key)
    return count > 0
  }

  /** Build key dengan konvensi: {namespace}:{tenantId}:{identifier} */
  buildKey(namespace: string, tenantId: string, identifier: string): string {
    return `${namespace}:${tenantId}:${identifier}`
  }
}
