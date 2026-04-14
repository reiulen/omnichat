import { createParamDecorator, ExecutionContext } from '@nestjs/common'
import type { User } from '@chatomni/database'

/**
 * @CurrentUser() — Extract user dari JWT payload.
 *
 * @example
 * async me(@CurrentUser() user: User) {}
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): Partial<User> => {
    const request = ctx.switchToHttp().getRequest<{ user?: Partial<User> }>()
    return request.user ?? {}
  },
)
