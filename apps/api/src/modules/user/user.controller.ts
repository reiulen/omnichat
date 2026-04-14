import { Controller, Patch, Body, Req, UseGuards } from '@nestjs/common'
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger'
import { UserService } from './user.service'
import { IsString, IsOptional, IsUrl } from 'class-validator'

class UpdateProfileDto {
  @IsString()
  @IsOptional()
  name?: string

  @IsUrl()
  @IsOptional()
  avatarUrl?: string
}

@ApiTags('Users')
@ApiBearerAuth('JWT')
@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Patch('profile')
  @ApiOperation({ summary: 'Update profile user dan sync cache Redis' })
  @ApiResponse({ status: 200, description: 'Profile berhasil diperbarui dan cache di-sync' })
  async updateProfile(
    @Req() req: { user: { sub: string } },
    @Body() dto: UpdateProfileDto,
  ) {
    return this.userService.updateProfile(req.user.sub, dto)
  }
}
