import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  Res,
  Req,
  Get,
} from '@nestjs/common'
import { Public } from '../../common/decorators/public.decorator'
import { IgnoreExpiration } from '../../common/decorators/ignore-expiration.decorator'
import { SkipTenantStatus } from '../../common/decorators/skip-tenant-status.decorator'
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiBadRequestResponse,
  ApiUnauthorizedResponse,
  ApiBearerAuth,
} from '@nestjs/swagger'
import type { FastifyReply } from 'fastify'
import { AuthService } from './auth.service'
import {
  LoginDto,
  RegisterDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  VerifyEmailDto,
} from './dto/auth.dto'

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @ApiOperation({
    summary: 'Daftar akun baru',
    description: 'Register akun ChatOmni baru. Tenant & workspace di-setup otomatis. Email verifikasi akan dikirim.',
  })
  @ApiBody({ type: RegisterDto })
  @ApiResponse({
    status: 201,
    description: 'Registrasi berhasil. Cek email untuk verifikasi.',
    schema: {
      example: {
        data: {
          id: 'cuid_xxx',
          email: 'owner@toko.com',
          name: 'Budi Santoso',
          tenantId: 'ten_xxx',
          message: 'Registrasi berhasil! Cek email untuk verifikasi akun.',
        },
        meta: { requestId: 'req_xxx' },
      },
    },
  })
  @ApiBadRequestResponse({ description: 'Validasi gagal atau email sudah terdaftar' })
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto)
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Login dan dapatkan access token',
    description: 'Login dengan email & password. Returns accessToken (15 menit) dan set refreshToken di httpOnly cookie (7 hari).',
  })
  @ApiBody({ type: LoginDto })
  @ApiResponse({
    status: 200,
    description: 'Login berhasil',
    schema: {
      example: {
        data: {
          accessToken: 'eyJhbGci...',
          user: {
            id: 'usr_xxx',
            email: 'owner@toko.com',
            name: 'Budi Santoso',
            role: 'OWNER',
            tenantId: 'ten_xxx',
          },
        },
        meta: { requestId: 'req_xxx' },
      },
    },
  })
  @ApiUnauthorizedResponse({ description: 'Email atau password salah' })
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    return this.authService.login(dto, reply)
  }

  @SkipTenantStatus()
  @ApiBearerAuth('JWT')
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Logout dan invalidate refresh token',
    description: 'Hapus httpOnly cookie refreshToken dan revoke token di database.',
  })
  @ApiResponse({ status: 200, description: 'Logout berhasil' })
  async logout(
    @Req() req: { user: { sub: string }; headers: Record<string, string> },
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    const authHeader = req.headers['authorization']
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : ''
    return this.authService.logout(req.user.sub, token, reply)
  }

  @SkipTenantStatus()
  @IgnoreExpiration()
  @ApiBearerAuth('JWT')
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Silent refresh access token',
    description: 'Gunakan refreshToken dari httpOnly cookie untuk mendapatkan accessToken baru. Client tidak perlu login ulang.',
  })
  @ApiResponse({
    status: 200,
    description: 'Access token baru berhasil di-generate',
    schema: {
      example: {
        data: { accessToken: 'eyJhbGci...' },
        meta: { requestId: 'req_xxx' },
      },
    },
  })
  @ApiUnauthorizedResponse({ description: 'Refresh token tidak valid atau sudah expired' })
  async refresh(@Res({ passthrough: true }) reply: FastifyReply) {
    return this.authService.refresh(reply)
  }

  @SkipTenantStatus()
  @ApiBearerAuth('JWT')
  @Get('me')
  @ApiOperation({
    summary: 'Dapatkan profile user yang sedang login (High-Performance)',
    description: 'Mengambil data dari Redis cache. Jika kosong, baru fetch ke DB.',
  })
  @ApiResponse({
    status: 200,
    description: 'Data profile user',
    schema: {
      example: {
        data: {
          id: 'usr_xxx',
          email: 'owner@toko.com',
          name: 'Budi Santoso',
          role: { id: 'rol_xxx', name: 'Owner', permissions: ['*'] },
          tenant: { id: 'ten_xxx', name: 'Toko Budi', slug: 'toko-budi', status: 'ACTIVE' },
        },
      },
    },
  })
  async getMe(@Req() req: { user: { sub: string } }) {
    return this.authService.getMe(req.user.sub)
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Request link reset password',
    description: 'Kirim email reset password ke alamat yang terdaftar. Link berlaku 1 jam.',
  })
  @ApiBody({ type: ForgotPasswordDto })
  @ApiResponse({
    status: 200,
    description: 'Email reset password dikirim (jika akun ditemukan)',
  })
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto.email)
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reset password dengan token dari email',
    description: 'Set password baru menggunakan token dari email reset password.',
  })
  @ApiBody({ type: ResetPasswordDto })
  @ApiResponse({ status: 200, description: 'Password berhasil diubah' })
  @ApiBadRequestResponse({ description: 'Token tidak valid atau sudah expired' })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto.token, dto.newPassword)
  }

  @Public()
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verifikasi email dari link yang dikirim saat register',
  })
  @ApiBody({ type: VerifyEmailDto })
  @ApiResponse({ status: 200, description: 'Email berhasil diverifikasi' })
  async verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.authService.verifyEmail(dto.token)
  }
}
