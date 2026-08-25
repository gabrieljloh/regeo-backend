import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository, InjectDataSource } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { RecordEntity } from '../../database/entities/record.entity';
import { HistoryEntity, HistoryAction } from '../../database/entities/history.entity';
import { CreateRecordDto } from './dto/create-record.dto';
import { UpdateRecordDto } from './dto/update-record.dto';
import { NearbyRecordsDto } from './dto/nearby-records.dto';

@Injectable()
export class RecordsService {
  constructor(
    @InjectRepository(RecordEntity)
    private readonly recordRepository: Repository<RecordEntity>,

    @InjectRepository(HistoryEntity)
    private readonly historyRepository: Repository<HistoryEntity>,

    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async create(dto: CreateRecordDto, authorId: string): Promise<RecordEntity> {
    if (dto.localId) {
      const existing = await this.recordRepository.findOne({ where: { localId: dto.localId } });
      if (existing) throw new ConflictException('Registro com esse localId já existe');
    }

    const record = this.recordRepository.create({
      location: { type: 'Point', coordinates: [dto.longitude, dto.latitude] } as any,
      type: dto.type,
      diameterMm: dto.diameterMm,
      material: dto.material,
      observations: dto.observations,
      localId: dto.localId,
      authorId,
    });

    const saved = await this.recordRepository.save(record);

    await this.historyRepository.save(
      this.historyRepository.create({
        recordId: saved.id,
        authorId,
        action: HistoryAction.CREATED,
      }),
    );

    return saved;
  }

  async findAll(): Promise<any[]> {
    return this.dataSource.query(
      `SELECT r.*, ST_AsText(r.location) AS location_wkt,
              u.email AS author_name
       FROM records r
       LEFT JOIN users u ON u.id = r.author_id
       ORDER BY r.created_at DESC`,
    );
  }

  async findNearby(dto: NearbyRecordsDto): Promise<RecordEntity[]> {
    const { lat, lng, radiusMeters = 500 } = dto;

    // ST_DWithin com geography usa metros diretamente
    const results = await this.dataSource.query<RecordEntity[]>(
      `
      SELECT r.*, ST_AsText(r.location) AS location_wkt,
             ST_Distance(r.location::geography, ST_MakePoint($1, $2)::geography) AS distance_meters
      FROM records r
      WHERE ST_DWithin(r.location::geography, ST_MakePoint($1, $2)::geography, $3)
      ORDER BY distance_meters ASC
      `,
      [lng, lat, radiusMeters],
    );

    return results;
  }

  async findOne(id: string): Promise<RecordEntity> {
    const record = await this.recordRepository.findOne({
      where: { id },
      relations: ['photos', 'author'],
    });

    if (!record) throw new NotFoundException('Registro não encontrado');
    return record;
  }

  async update(id: string, dto: UpdateRecordDto, userId: string): Promise<RecordEntity> {
    const record = await this.findOne(id);

    if (record.authorId !== userId) {
      throw new ForbiddenException('Somente o autor pode editar este registro');
    }

    const before = { ...record };

    if (dto.latitude !== undefined && dto.longitude !== undefined) {
      record.location = { type: 'Point', coordinates: [dto.longitude, dto.latitude] } as any;
    }
    if (dto.type !== undefined) record.type = dto.type;
    if (dto.diameterMm !== undefined) record.diameterMm = dto.diameterMm;
    if (dto.material !== undefined) record.material = dto.material;
    if (dto.observations !== undefined) record.observations = dto.observations;

    const saved = await this.recordRepository.save(record);

    await this.historyRepository.save(
      this.historyRepository.create({
        recordId: id,
        authorId: userId,
        action: HistoryAction.UPDATED,
        changes: { before, after: dto },
      }),
    );

    return saved;
  }

  async remove(id: string, userId: string): Promise<void> {
    const record = await this.findOne(id);

    if (record.authorId !== userId) {
      throw new ForbiddenException('Somente o autor pode remover este registro');
    }

    await this.recordRepository.remove(record);
  }
}
