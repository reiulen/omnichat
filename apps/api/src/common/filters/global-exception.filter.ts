import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common'
import type { FastifyReply } from 'fastify'
import { ServerResponse } from 'http'
import { randomUUID } from 'crypto'

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name)

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const reply = ctx.getResponse<FastifyReply | ServerResponse>()
    const requestId = randomUUID()

    let status = HttpStatus.INTERNAL_SERVER_ERROR
    let code = 'INTERNAL_ERROR'
    let message = 'Terjadi kesalahan pada server'
    let field: string | undefined

    if (exception instanceof HttpException) {
      status = exception.getStatus()
      const response = exception.getResponse() as
        | string
        | { message: string | string[]; error?: string; field?: string }

      if (typeof response === 'string') {
        message = response
      } else {
        const msg = response.message
        message = Array.isArray(msg) ? msg[0] ?? message : msg
        field = response.field
      }

      // Map HTTP status to error code
      const codeMap: Record<number, string> = {
        400: 'VALIDATION_ERROR',
        401: 'UNAUTHORIZED',
        403: 'FORBIDDEN',
        404: 'NOT_FOUND',
        409: 'CONFLICT',
        422: 'UNPROCESSABLE',
        429: 'RATE_LIMITED',
        402: 'CREDIT_INSUFFICIENT',
        502: 'INTEGRATION_ERROR',
      }
      code = codeMap[status] ?? 'INTERNAL_ERROR'
    } else {
      // Log unexpected errors (Unhandled Exception)
      const err = exception instanceof Error ? exception : new Error(String(exception))
      this.logger.error(
        { 
          message: err.message,
          stack: err.stack,
          requestId 
        },
        'Unhandled exception',
      )
    }

    const body = {
      error: {
        code,
        message,
        ...(field !== undefined ? { field } : {}),
        requestId,
      },
    }

    if (reply && 'status' in reply && typeof reply.status === 'function') {
      void (reply as FastifyReply).status(status).send(body)
    } else if (reply instanceof ServerResponse || (reply && 'raw' in reply)) {
      const rawResponse = (reply as { raw?: ServerResponse }).raw || (reply as ServerResponse)
      
      if (rawResponse) {
        rawResponse.statusCode = status
        if (typeof rawResponse.setHeader === 'function') {
          rawResponse.setHeader('Content-Type', 'application/json')
        }
        if (typeof rawResponse.end === 'function') {
          rawResponse.end(JSON.stringify(body))
        }
      }
    }
  }
}
