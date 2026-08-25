import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { RecordEntity } from './record.entity';
import { UserEntity } from './user.entity';

export enum HistoryAction {
  CREATED = 'created',
  UPDATED = 'updated',
  PHOTO_ADDED = 'photo_added',
  PHOTO_REMOVED = 'photo_removed',
}

@Entity('history')
export class HistoryEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => RecordEntity, (record) => record.history, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'record_id' })
  record: RecordEntity;

  @Column({ name: 'record_id' })
  recordId: string;

  @ManyToOne(() => UserEntity, (user) => user.historyEntries)
  @JoinColumn({ name: 'author_id' })
  author: UserEntity;

  @Column({ name: 'author_id' })
  authorId: string;

  @Column({ type: 'enum', enum: HistoryAction })
  action: HistoryAction;

  @Column({ type: 'jsonb', nullable: true })
  changes: Record<string, unknown>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
