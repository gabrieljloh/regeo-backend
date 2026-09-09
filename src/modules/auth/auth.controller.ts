import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { AuthService } from './auth.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { SignupDto } from './dto/signup.dto';

@ApiTags('Auth')
@ApiBearerAuth()
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('signup')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Auto-cadastro de técnico (público)' })
  signup(@Body() dto: SignupDto) {
    return this.authService.signup(dto);
  }

  @Get('me')
  @ApiOperation({ summary: 'Retorna o perfil do usuário autenticado' })
  async getMe(@CurrentUser() user: { id: string }) {
    return this.authService.syncUserProfile(user.id);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Atualiza o nome do próprio perfil' })
  async updateMe(@CurrentUser() user: { id: string }, @Body() dto: UpdateProfileDto) {
    return this.authService.updateName(user.id, dto.name);
  }
}
