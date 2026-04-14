import { SetMetadata } from '@nestjs/common'

export const SKIP_TENANT_STATUS_KEY = 'skipTenantStatus'
export const SkipTenantStatus = () => SetMetadata(SKIP_TENANT_STATUS_KEY, true)
