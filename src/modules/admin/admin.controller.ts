import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AdminService } from './admin.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@ApiTags('Admin')
@ApiBearerAuth()
@Roles('admin')
@UseGuards(RolesGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('users')
  @ApiOperation({ summary: 'Lista todos os usuários do sistema' })
  listUsers() {
    return this.adminService.listUsers();
  }

  @Post('users')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Cria um novo usuário' })
  createUser(@Body() dto: CreateUserDto) {
    return this.adminService.createUser(dto.email, dto.password, dto.role, dto.name, dto.matricula);
  }

  @Patch('users/:id')
  @ApiOperation({ summary: 'Atualiza nome e/ou perfil de um usuário' })
  updateUser(@Param('id') id: string, @Body() dto: UpdateUserDto, @CurrentUser() user: { id: string }) {
    return this.adminService.updateUser(id, dto, user.id);
  }

  @Patch('users/:id/reactivate')
  @ApiOperation({ summary: 'Reativa um usuário desativado' })
  reactivateUser(@Param('id') id: string) {
    return this.adminService.reactivateUser(id);
  }

  @Delete('users/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Desativa um usuário (soft-delete) e bloqueia o login' })
  deactivateUser(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    return this.adminService.deactivateUser(id, user.id);
  }
}
