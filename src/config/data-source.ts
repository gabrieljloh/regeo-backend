import 'dotenv/config';
import { DataSource } from 'typeorm';
import { UserEntity } from '../database/entities/user.entity';
import { RecordEntity } from '../database/entities/record.entity';
import { PhotoEntity } from '../database/entities/photo.entity';
import { HistoryEntity } from '../database/entities/history.entity';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 5432,
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  entities: [UserEntity, RecordEntity, PhotoEntity, HistoryEntity],
  migrations: ['src/database/migrations/*.ts'],
});
