import { IsEmail, IsString, MinLength, MaxLength } from 'class-validator'
import { ApiProperty } from '@nestjs/swagger'

export class LoginDto {
  @ApiProperty({
    example: 'owner@toko.com',
    description: 'Email akun ChatOmni',
  })
  @IsEmail({}, { message: 'Format email tidak valid' })
  email!: string

  @ApiProperty({
    example: 'Password@123',
    description: 'Password akun',
    minLength: 8,
  })
  @IsString()
  @MinLength(8, { message: 'Password minimal 8 karakter' })
  @MaxLength(100)
  password!: string
}

export class RegisterDto {
  @ApiProperty({ example: 'Budi Santoso' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string

  @ApiProperty({ example: 'owner@toko.com' })
  @IsEmail({}, { message: 'Format email tidak valid' })
  email!: string

  @ApiProperty({ example: 'Password@123', minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(100)
  password!: string

  @ApiProperty({ example: 'Toko Keren', description: 'Nama toko / bisnis' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  storeName!: string
}

export class RefreshTokenDto {
  @ApiProperty({ description: 'Refresh token (biasanya dari httpOnly cookie, tidak perlu dikirim manual)' })
  @IsString()
  refreshToken!: string
}

export class ForgotPasswordDto {
  @ApiProperty({ example: 'owner@toko.com' })
  @IsEmail()
  email!: string
}

export class ResetPasswordDto {
  @ApiProperty({ description: 'Token dari email reset password' })
  @IsString()
  token!: string

  @ApiProperty({ example: 'NewPassword@123', minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(100)
  newPassword!: string
}

export class VerifyEmailDto {
  @ApiProperty({ description: 'Token verifikasi dari email' })
  @IsString()
  token!: string
}
