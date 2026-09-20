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
      address: dto.address,
      bairro: dto.bairro,
      accessCondition: dto.accessCondition,
      openingStatus: dto.openingStatus,
      turnsOpen: dto.turnsOpen,
      actsAsDischarge: dto.actsAsDischarge,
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

  async findByLocalId(localId: string): Promise<RecordEntity | null> {
    return this.recordRepository.findOne({ where: { localId } });
  }

  async findAll(): Promise<any[]> {
    return this.dataSource.query(
      `SELECT r.*, ST_AsText(r.location) AS location_wkt,
              u.name AS author_name,
              u.matricula AS author_matricula,
              (SELECT p.public_url FROM photos p WHERE p.record_id = r.id ORDER BY p."order" ASC LIMIT 1) AS photo_url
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
             u.name AS author_name,
             u.matricula AS author_matricula,
             (SELECT p.public_url FROM photos p WHERE p.record_id = r.id ORDER BY p."order" ASC LIMIT 1) AS photo_url,
             ST_Distance(r.location::geography, ST_MakePoint($1, $2)::geography) AS distance_meters
      FROM records r
      LEFT JOIN users u ON u.id = r.author_id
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
    });

    if (!record) throw new NotFoundException('Registro não encontrado');
    return record;
  }

  async findOneDetail(id: string): Promise<any> {
    const rows = await this.dataSource.query(
      `SELECT
         r.id,
         ST_AsGeoJSON(r.location)::json AS location,
         r.diameter_mm AS "diameterMm",
         r.type,
         r.material,
         r.observations,
         r.address,
         r.bairro,
         r.access_condition AS "accessCondition",
         r.opening_status AS "openingStatus",
         r.turns_open AS "turnsOpen",
         r.acts_as_discharge AS "actsAsDischarge",
         r.local_id AS "localId",
         r.author_id AS "authorId",
         r.created_at AS "createdAt",
         r.updated_at AS "updatedAt",
         json_build_object('id', u.id, 'name', u.name, 'email', u.email, 'matricula', u.matricula) AS author,
         COALESCE(
           json_agg(DISTINCT jsonb_build_object(
             'id', p.id,
             'publicUrl', p.public_url,
             'order', p."order"
           )) FILTER (WHERE p.id IS NOT NULL),
           '[]'::json
         ) AS photos,
         COALESCE(
           json_agg(DISTINCT jsonb_build_object(
             'id', h.id,
             'authorId', h.author_id,
             -- created_at é UTC; emite com sufixo 'Z' para o cliente não interpretar como horário local
             'createdAt', to_char(h.created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
             'action', h.action,
             'author', json_build_object('name', hu.name, 'matricula', hu.matricula)
           )) FILTER (WHERE h.id IS NOT NULL),
           '[]'::json
         ) AS history
       FROM records r
       LEFT JOIN users u ON u.id = r.author_id
       LEFT JOIN photos p ON p.record_id = r.id
       LEFT JOIN history h ON h.record_id = r.id
       LEFT JOIN users hu ON hu.id = h.author_id
       WHERE r.id = $1
       GROUP BY r.id, u.id, u.name, u.email, u.matricula`,
      [id],
    );

    if (!rows[0]) throw new NotFoundException('Registro não encontrado');
    return rows[0];
  }

  async update(id: string, dto: UpdateRecordDto, userId: string, userRole: string): Promise<any> {
    const record = await this.findOne(id);

    if (record.authorId !== userId && userRole !== 'admin') {
      throw new ForbiddenException('Somente o autor ou um admin pode editar este registro');
    }

    // Use raw SQL for location to avoid TypeORM converting the WKB hex back through ST_GeomFromGeoJSON
    if (dto.latitude !== undefined && dto.longitude !== undefined) {
      await this.dataSource.query(
        `UPDATE records SET location = ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography WHERE id = $3`,
        [dto.longitude, dto.latitude, id],
      );
    }

    // Update non-spatial fields only — avoids TypeORM touching the geography column
    const patch: Partial<RecordEntity> = {};
    if (dto.type !== undefined) patch.type = dto.type;
    if (dto.diameterMm !== undefined) patch.diameterMm = dto.diameterMm;
    if (dto.material !== undefined) patch.material = dto.material;
    if (dto.observations !== undefined) patch.observations = dto.observations;
    if (dto.address !== undefined) patch.address = dto.address;
    if (dto.bairro !== undefined) patch.bairro = dto.bairro;
    if (dto.accessCondition !== undefined) patch.accessCondition = dto.accessCondition;
    if (dto.openingStatus !== undefined) patch.openingStatus = dto.openingStatus;
    if (dto.turnsOpen !== undefined) patch.turnsOpen = dto.turnsOpen;
    if (dto.actsAsDischarge !== undefined) patch.actsAsDischarge = dto.actsAsDischarge;

    if (Object.keys(patch).length > 0) {
      await this.recordRepository.update(id, patch);
    }

    await this.historyRepository.save(
      this.historyRepository.create({
        recordId: id,
        authorId: userId,
        action: HistoryAction.UPDATED,
        changes: { after: dto },
      }),
    );

    return this.findOneDetail(id);
  }

  async remove(id: string, userId: string, userRole: string): Promise<void> {
    const record = await this.findOne(id);

    if (record.authorId !== userId && userRole !== 'admin') {
      throw new ForbiddenException('Somente o autor ou um admin pode remover este registro');
    }

    await this.recordRepository.remove(record);
  }
}
