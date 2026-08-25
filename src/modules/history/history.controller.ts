import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { HistoryService } from './history.service';

@ApiTags('History')
@ApiBearerAuth()
@Controller('records/:recordId/history')
export class HistoryController {
  constructor(private readonly historyService: HistoryService) {}

  @Get()
  @ApiOperation({ summary: 'Retorna o histórico de edições de um registro' })
  findByRecord(@Param('recordId', ParseUUIDPipe) recordId: string) {
    return this.historyService.findByRecord(recordId);
  }
}
