import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { UserEntity } from '../database/entities/user.entity';
import { RecordEntity } from '../database/entities/record.entity';
import { PhotoEntity } from '../database/entities/photo.entity';
import { HistoryEntity } from '../database/entities/history.entity';

export const databaseConfig = (): TypeOrmModuleOptions => ({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 5432,
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  ssl: { rejectUnauthorized: false },
  extra: { statement_cache_size: 0 },
  entities: [UserEntity, RecordEntity, PhotoEntity, HistoryEntity],
  migrations: ['dist/database/migrations/*.js'],
  synchronize: false,
  logging: process.env.NODE_ENV === 'development',
});
