import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HistoryEntity } from '../../database/entities/history.entity';

@Injectable()
export class HistoryService {
  constructor(
    @InjectRepository(HistoryEntity)
    private readonly historyRepository: Repository<HistoryEntity>,
  ) {}

  async findByRecord(recordId: string): Promise<HistoryEntity[]> {
    return this.historyRepository.find({
      where: { recordId },
      relations: ['author'],
      order: { createdAt: 'DESC' },
    });
  }
}
