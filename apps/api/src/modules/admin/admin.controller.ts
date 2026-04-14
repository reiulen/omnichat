import { Controller, Post, Get, Body, Res, Req, HttpCode, HttpStatus } from '@nestjs/common'
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger'
import { AdminService } from './admin.service'
import { LoginAdminDto } from './dto/admin.dto'
import { Public } from '../../common/decorators/public.decorator'
import type { FastifyReply } from 'fastify'

@ApiTags('Admin-Internal')
@Controller('admin/auth')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login Internal Super Admin' })
  async login(@Body() dto: LoginAdminDto, @Res({ passthrough: true }) reply: FastifyReply) {
    return this.adminService.login(dto, reply)
  }

  @ApiBearerAuth('JWT')
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Logout Internal Super Admin' })
  async logout(
    @Req() req: { user: { id: string } },
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    return this.adminService.logout(req.user.id, reply)
  }

  @ApiBearerAuth('JWT')
  @Get('me')
  @ApiOperation({ summary: 'Get profile Internal Super Admin' })
  async getMe(@Req() req: { user: { id: string } }) {
    return this.adminService.getMe(req.user.id)
  }
}
