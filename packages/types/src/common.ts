import { z } from 'zod'

export interface PaginatedResult<T> {
  items: T[]
  total: number
  page: number
  limit: number
}

export interface ApiResponse<T> {
  data: T
  meta: {
    requestId: string
    total?: number
    page?: number
    limit?: number
    totalPages?: number
  }
}

export interface ApiError {
  error: {
    code: string
    message: string
    field?: string
    requestId: string
  }
}

export const PaginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
  q: z.string().optional(),
})

export type PaginationQuery = z.infer<typeof PaginationSchema>
