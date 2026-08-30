import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { RecordsService } from './records.service';
import { CreateRecordDto } from './dto/create-record.dto';
import { UpdateRecordDto } from './dto/update-record.dto';
import { NearbyRecordsDto } from './dto/nearby-records.dto';

@ApiTags('Records')
@ApiBearerAuth()
@Controller('records')
export class RecordsController {
  constructor(private readonly recordsService: RecordsService) {}

  @Post()
  @ApiOperation({ summary: 'Cria um novo registro de rede' })
  create(
    @Body() dto: CreateRecordDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.recordsService.create(dto, user.id);
  }

  @Get('all')
  @Roles('admin')
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Retorna todos os registros — apenas admin' })
  findAll() {
    return this.recordsService.findAll();
  }

  @Get('nearby')
  @ApiOperation({ summary: 'Busca registros próximos a uma coordenada' })
  findNearby(@Query() dto: NearbyRecordsDto) {
    return this.recordsService.findNearby(dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Retorna um registro pelo ID' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.recordsService.findOneDetail(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Atualiza um registro' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRecordDto,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.recordsService.update(id, dto, user.id, user.role);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove um registro' })
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: { id: string; role: string },
  ) {
    return this.recordsService.remove(id, user.id, user.role);
  }
}
