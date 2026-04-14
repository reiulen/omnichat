import 'fastify';
import { FastifyCookieOptions } from '@fastify/cookie';

declare module 'fastify' {
  interface FastifyInstance {
    // Manually ensure cookie methods are recognized if automatic augmentation fails
    serializeCookie(name: string, value: string, opts?: FastifyCookieOptions): string;
    parseCookie(cookie: string): { [key: string]: string };
    signCookie(value: string, secret?: string): string;
    unsignCookie(value: string, secret?: string): string;
  }
}
