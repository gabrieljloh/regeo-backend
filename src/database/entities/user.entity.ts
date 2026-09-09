import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { RecordEntity } from './record.entity';
import { HistoryEntity } from './history.entity';

@Entity('users')
export class UserEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ length: 255 })
  name: string;

  @Column({ unique: true, length: 255 })
  email: string;

  // Matrícula interna da empresa — única (índice parcial no banco), numérica.
  // Nullable: contas antigas podem não ter matrícula.
  @Column({ length: 30, nullable: true })
  matricula: string | null;

  @Column({ default: true })
  active: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => RecordEntity, (record) => record.author)
  records: RecordEntity[];

  @OneToMany(() => HistoryEntity, (history) => history.author)
  historyEntries: HistoryEntity[];
}
