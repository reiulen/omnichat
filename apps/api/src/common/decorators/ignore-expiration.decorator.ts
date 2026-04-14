import { SetMetadata } from '@nestjs/common'

export const IGNORE_EXPIRATION_KEY = 'ignoreExpiration'
export const IgnoreExpiration = () => SetMetadata(IGNORE_EXPIRATION_KEY, true)
