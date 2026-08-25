import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1000000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Ativa a extensão PostGIS (já disponível no Supabase, só precisa habilitar)
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS postgis`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "users" (
        "id"         UUID PRIMARY KEY,
        "name"       VARCHAR(255) NOT NULL,
        "email"      VARCHAR(255) NOT NULL UNIQUE,
        "active"     BOOLEAN NOT NULL DEFAULT true,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "records" (
        "id"           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "location"     GEOGRAPHY(POINT, 4326) NOT NULL,
        "diameter_mm"  NUMERIC(5, 2),
        "type"         VARCHAR(50),
        "material"     VARCHAR(50),
        "observations" TEXT,
        "local_id"     VARCHAR(255) UNIQUE,
        "author_id"    UUID NOT NULL REFERENCES "users"("id"),
        "created_at"   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "updated_at"   TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    // Índice GIST para buscas espaciais com ST_DWithin
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_records_location_gist"
      ON "records" USING GIST ("location")
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "photos" (
        "id"           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "record_id"    UUID NOT NULL REFERENCES "records"("id") ON DELETE CASCADE,
        "storage_path" TEXT NOT NULL,
        "public_url"   TEXT NOT NULL,
        "order"        INTEGER NOT NULL DEFAULT 0,
        "created_at"   TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "history_action_enum" AS ENUM ('created', 'updated', 'photo_added', 'photo_removed');
      EXCEPTION WHEN duplicate_object THEN null;
      END $$
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "history" (
        "id"         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "record_id"  UUID NOT NULL REFERENCES "records"("id") ON DELETE CASCADE,
        "author_id"  UUID NOT NULL REFERENCES "users"("id"),
        "action"     history_action_enum NOT NULL,
        "changes"    JSONB,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_history_record_id"
      ON "history" ("record_id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "history"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "history_action_enum"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "photos"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "records"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "users"`);
  }
}
