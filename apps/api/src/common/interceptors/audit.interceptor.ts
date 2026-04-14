import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common'
import { Observable } from 'rxjs'
import { tap } from 'rxjs/operators'
import { AuditService } from '../../modules/audit/audit.service'
import type { FastifyRequest } from 'fastify'

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name)

  constructor(private readonly auditService: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<FastifyRequest & { user?: any; tenantId?: string }>()
    const { method, url, ip, headers, body } = request
    const userAgent = headers['user-agent']
    
    const isMutation = ['POST', 'PATCH', 'DELETE'].includes(method)
    
    const isAuthRoute = url.includes('/auth/login') || url.includes('/auth/register')

    return next.handle().pipe(
      tap({
        next: (data) => {
          if (isMutation && !isAuthRoute) {
            const userId = request.user?.id
            const tenantId = request.tenantId || request.user?.tenantId

            this.auditService.log({
              tenantId,
              userId,
              action: `${method} ${url}`,
              resourceType: this.getResourceType(url),
              newData: body,
              ipAddress: ip,
              userAgent,
            }).catch(err => this.logger.error('Background Audit Log failed', err))
          }
        },
      }),
    )
  }

  private getResourceType(url: string): string {
    const parts = url.split('/')
    return parts[2] || 'unknown'
  }
}
