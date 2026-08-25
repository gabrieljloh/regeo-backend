import { Injectable, Logger } from '@nestjs/common';
import { RecordsService } from '../records/records.service';
import { SyncBatchDto } from './dto/sync-batch.dto';

export interface SyncResult {
  created: string[];
  skipped: string[];
  failed: { localId: string; reason: string }[];
}

@Injectable()
export class SyncService {
  private readonly logger = new Logger(SyncService.name);

  constructor(private readonly recordsService: RecordsService) {}

  async syncBatch(dto: SyncBatchDto, authorId: string): Promise<SyncResult> {
    const result: SyncResult = { created: [], skipped: [], failed: [] };

    for (const recordDto of dto.records) {
      try {
        await this.recordsService.create(recordDto, authorId);
        result.created.push(recordDto.localId);
      } catch (error) {
        if (error.status === 409) {
          // ConflictException — localId já existe, registro já sincronizado
          result.skipped.push(recordDto.localId);
        } else {
          this.logger.warn(`Falha ao sincronizar registro localId=${recordDto.localId}: ${error.message}`);
          result.failed.push({ localId: recordDto.localId, reason: error.message });
        }
      }
    }

    return result;
  }
}
