import { Injectable, Logger } from '@nestjs/common';
import { RecordsService } from '../records/records.service';
import { SyncBatchDto } from './dto/sync-batch.dto';

export interface SyncResult {
  created: { localId: string; id: string }[];
  skipped: { localId: string; id: string }[];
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
        const saved = await this.recordsService.create(recordDto, authorId);
        result.created.push({ localId: recordDto.localId, id: saved.id });
      } catch (error) {
        if (error.status === 409) {
          // ConflictException — localId já existe, registro já sincronizado.
          // Devolve o id de servidor para o cliente conseguir anexar fotos pendentes.
          const existing = await this.recordsService.findByLocalId(recordDto.localId);
          if (existing) {
            result.skipped.push({ localId: recordDto.localId, id: existing.id });
          } else {
            result.failed.push({ localId: recordDto.localId, reason: 'conflito de localId sem registro correspondente' });
          }
        } else {
          this.logger.warn(`Falha ao sincronizar registro localId=${recordDto.localId}: ${error.message}`);
          result.failed.push({ localId: recordDto.localId, reason: error.message });
        }
      }
    }

    return result;
  }
}
