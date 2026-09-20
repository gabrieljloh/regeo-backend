import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
  JoinColumn,
  Index,
} from 'typeorm';
import { UserEntity } from './user.entity';
import { PhotoEntity } from './photo.entity';
import { HistoryEntity } from './history.entity';

export enum ValveType {
  GATE = 'gate',
  BUTTERFLY = 'butterfly',
  BALL = 'ball',
  CHECK = 'check',
  OTHER = 'other',
}

export enum PipeMaterial {
  PVC = 'pvc',
  PVC_DEFOFO = 'pvc_defofo',
  PVC_PBA = 'pvc_pba',
  FERRO_FUNDIDO = 'ferro_fundido',
  AMIANTO = 'amianto',
  PEAD = 'pead',
}

export enum AccessCondition {
  ACCESSIBLE = 'accessible',
  OBSTRUCTED = 'obstructed',
}

export enum OpeningStatus {
  FULLY_OPEN = 'fully_open',
  FULLY_CLOSED = 'fully_closed',
  PARTIALLY_OPEN = 'partially_open',
}

@Entity('records')
export class RecordEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Coluna de geometria PostGIS — armazenada como texto WKT, consultada via SQL raw
  // Índice GIST criado na migration para performance em buscas espaciais
  @Index()
  @Column({
    type: 'geography',
    spatialFeatureType: 'Point',
    srid: 4326,
    nullable: false,
    name: 'location',
  })
  location: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, name: 'diameter_mm', nullable: true })
  diameterMm: number;

  @Column({ type: 'enum', enum: ValveType, nullable: true })
  type: ValveType;

  @Column({ type: 'enum', enum: PipeMaterial, nullable: true })
  material: PipeMaterial;

  @Column({ type: 'text', nullable: true })
  observations: string;

  @Column({ type: 'text', nullable: true })
  address: string;

  // Bairro do registro — capturado separadamente do address (logradouro) para
  // permitir agrupamento/visão macro por bairro na cidade.
  @Column({ type: 'text', nullable: true })
  bairro: string;

  @Column({ type: 'enum', enum: AccessCondition, nullable: true, name: 'access_condition' })
  accessCondition: AccessCondition;

  @Column({ type: 'enum', enum: OpeningStatus, nullable: true, name: 'opening_status' })
  openingStatus: OpeningStatus;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true, name: 'turns_open' })
  turnsOpen: number;

  // Quando totalmente fechada: indica se a válvula atua como descarga da rede
  // (true) ou está apenas fechada por manutenção (false/null).
  @Column({ type: 'boolean', nullable: true, name: 'acts_as_discharge' })
  actsAsDischarge: boolean;

  // Identificador local gerado pelo app offline (usado para deduplicação no sync)
  @Column({ name: 'local_id', unique: true, nullable: true })
  localId: string;

  @ManyToOne(() => UserEntity, (user) => user.records, { nullable: false })
  @JoinColumn({ name: 'author_id' })
  author: UserEntity;

  @Column({ name: 'author_id' })
  authorId: string;

  @OneToMany(() => PhotoEntity, (photo) => photo.record, { cascade: true })
  photos: PhotoEntity[];

  @OneToMany(() => HistoryEntity, (history) => history.record, { cascade: true })
  history: HistoryEntity[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
