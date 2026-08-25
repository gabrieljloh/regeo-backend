import { Module } from '@nestjs/common';
import { RecordsModule } from '../records/records.module';
import { SyncController } from './sync.controller';
import { SyncService } from './sync.service';

@Module({
  imports: [RecordsModule],
  controllers: [SyncController],
  providers: [SyncService],
})
export class SyncModule {}
