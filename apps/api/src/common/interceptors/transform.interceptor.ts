import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common'
import { Observable, map } from 'rxjs'
import { randomUUID } from 'crypto'

export interface PaginatedData<T> {
  items: T[]
  total: number
  page: number
  limit: number
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, unknown> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<unknown> {
    const requestId = randomUUID()

    return next.handle().pipe(
      map((data) => {
        if (data && typeof data === 'object' && 'items' in data && 'total' in data) {
          const { items, total, page, limit } = data as Record<string, unknown>
          return {
            data: items,
            meta: {
              requestId,
              total: Number(total),
              page: Number(page),
              limit: Number(limit),
              totalPages: limit ? Math.ceil(Number(total) / Number(limit)) : 1,
            },
          }
        }

        return {
          data,
          meta: { requestId },
        }
      }),
    )
  }
}
