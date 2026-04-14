import { createParamDecorator, ExecutionContext } from '@nestjs/common'

export interface CurrentTenantPayload {
  tenantId: string
}

export const CurrentTenant = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest<{ tenantId?: string }>()
    return request.tenantId ?? ''
  },
)
