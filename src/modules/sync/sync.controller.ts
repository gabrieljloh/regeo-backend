import { Controller, Post, Body } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { SyncService } from './sync.service';
import { SyncBatchDto } from './dto/sync-batch.dto';

@ApiTags('Sync')
@ApiBearerAuth()
@Controller('sync')
export class SyncController {
  constructor(private readonly syncService: SyncService) {}

  @Post('batch')
  @ApiOperation({
    summary: 'Sincroniza registros criados offline em lote',
    description:
      'Idempotente: registros com localId já existente são ignorados (não geram erro). ' +
      'Retorna IDs criados, ignorados e falhos.',
  })
  syncBatch(
    @Body() dto: SyncBatchDto,
    @CurrentUser() user: { id: string },
  ) {
    return this.syncService.syncBatch(dto, user.id);
  }
}
