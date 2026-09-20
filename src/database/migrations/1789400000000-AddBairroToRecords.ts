import { MigrationInterface, QueryRunner } from "typeorm";

export class AddBairroToRecords1789400000000 implements MigrationInterface {
    name = 'AddBairroToRecords1789400000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Bairro capturado separadamente do address (logradouro), permitindo
        // agrupar os registros por bairro na Lista. Nullable — registros antigos
        // ficam null sem quebrar nada.
        await queryRunner.query(`ALTER TABLE "records" ADD COLUMN IF NOT EXISTS "bairro" text`);

        // Backfill dos registros antigos: até então o bairro era concatenado no
        // address no formato "logradouro, bairro". Extrai o trecho após a
        // primeira vírgula para os registros que ainda não têm bairro.
        await queryRunner.query(`
            UPDATE "records"
            SET "bairro" = NULLIF(TRIM(SUBSTRING("address" FROM POSITION(',' IN "address") + 1)), '')
            WHERE "bairro" IS NULL AND "address" LIKE '%,%'
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "records" DROP COLUMN IF EXISTS "bairro"`);
    }
}
