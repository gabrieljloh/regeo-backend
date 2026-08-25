import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { RecordEntity } from './record.entity';

@Entity('photos')
export class PhotoEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => RecordEntity, (record) => record.photos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'record_id' })
  record: RecordEntity;

  @Column({ name: 'record_id' })
  recordId: string;

  @Column({ name: 'storage_path' })
  storagePath: string;

  @Column({ name: 'public_url' })
  publicUrl: string;

  @Column({ default: 0 })
  order: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
