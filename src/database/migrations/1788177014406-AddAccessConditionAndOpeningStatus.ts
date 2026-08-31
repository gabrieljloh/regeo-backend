import { MigrationInterface, QueryRunner } from "typeorm";

export class AddAccessConditionAndOpeningStatus1788177014406 implements MigrationInterface {
    name = 'AddAccessConditionAndOpeningStatus1788177014406'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "photos" DROP CONSTRAINT "photos_record_id_fkey"`);
        await queryRunner.query(`ALTER TABLE "history" DROP CONSTRAINT "history_author_id_fkey"`);
        await queryRunner.query(`ALTER TABLE "history" DROP CONSTRAINT "history_record_id_fkey"`);
        await queryRunner.query(`ALTER TABLE "records" DROP CONSTRAINT "records_author_id_fkey"`);
        await queryRunner.query(`DROP INDEX "public"."idx_history_record_id"`);
        await queryRunner.query(`DROP INDEX "public"."idx_records_location_gist"`);
        await queryRunner.query(`CREATE TYPE "public"."records_access_condition_enum" AS ENUM('accessible', 'obstructed')`);
        await queryRunner.query(`ALTER TABLE "records" ADD "access_condition" "public"."records_access_condition_enum"`);
        await queryRunner.query(`CREATE TYPE "public"."records_opening_status_enum" AS ENUM('fully_open', 'fully_closed', 'partially_open')`);
        await queryRunner.query(`ALTER TABLE "records" ADD "opening_status" "public"."records_opening_status_enum"`);
        await queryRunner.query(`ALTER TABLE "records" ADD "turns_open" numeric(5,2)`);
        await queryRunner.query(`ALTER TABLE "photos" DROP COLUMN "storage_path"`);
        await queryRunner.query(`ALTER TABLE "photos" ADD "storage_path" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "photos" DROP COLUMN "public_url"`);
        await queryRunner.query(`ALTER TABLE "photos" ADD "public_url" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "photos" DROP COLUMN "created_at"`);
        await queryRunner.query(`ALTER TABLE "photos" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "history" DROP COLUMN "created_at"`);
        await queryRunner.query(`ALTER TABLE "history" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "records" DROP COLUMN "type"`);
        await queryRunner.query(`CREATE TYPE "public"."records_type_enum" AS ENUM('gate', 'butterfly', 'ball', 'check', 'other')`);
        await queryRunner.query(`ALTER TABLE "records" ADD "type" "public"."records_type_enum"`);
        await queryRunner.query(`ALTER TABLE "records" DROP COLUMN "material"`);
        await queryRunner.query(`CREATE TYPE "public"."records_material_enum" AS ENUM('pvc', 'ferro_fundido', 'amianto', 'pead', 'other')`);
        await queryRunner.query(`ALTER TABLE "records" ADD "material" "public"."records_material_enum"`);
        await queryRunner.query(`ALTER TABLE "records" DROP CONSTRAINT "records_local_id_key"`);
        await queryRunner.query(`ALTER TABLE "records" DROP COLUMN "local_id"`);
        await queryRunner.query(`ALTER TABLE "records" ADD "local_id" character varying`);
        await queryRunner.query(`ALTER TABLE "records" ADD CONSTRAINT "UQ_5cbeb98391da651fa5ad9c3a60e" UNIQUE ("local_id")`);
        await queryRunner.query(`ALTER TABLE "records" DROP COLUMN "created_at"`);
        await queryRunner.query(`ALTER TABLE "records" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "records" DROP COLUMN "updated_at"`);
        await queryRunner.query(`ALTER TABLE "records" ADD "updated_at" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "created_at"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "updated_at"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "updated_at" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`CREATE INDEX "IDX_507448d978d0c92908b083da71" ON "records" ("location") `);
        await queryRunner.query(`ALTER TABLE "photos" ADD CONSTRAINT "FK_cae2583767dde8a783fe8f0815d" FOREIGN KEY ("record_id") REFERENCES "records"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "history" ADD CONSTRAINT "FK_327f1a6602c63b32ffe4ecae9b4" FOREIGN KEY ("record_id") REFERENCES "records"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "history" ADD CONSTRAINT "FK_bc8145c1f918b44c1623f4fd7b6" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "records" ADD CONSTRAINT "FK_2a7bfcd86c4e9a0d70645bdd6fc" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "records" DROP CONSTRAINT "FK_2a7bfcd86c4e9a0d70645bdd6fc"`);
        await queryRunner.query(`ALTER TABLE "history" DROP CONSTRAINT "FK_bc8145c1f918b44c1623f4fd7b6"`);
        await queryRunner.query(`ALTER TABLE "history" DROP CONSTRAINT "FK_327f1a6602c63b32ffe4ecae9b4"`);
        await queryRunner.query(`ALTER TABLE "photos" DROP CONSTRAINT "FK_cae2583767dde8a783fe8f0815d"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_507448d978d0c92908b083da71"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "updated_at"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "created_at"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "records" DROP COLUMN "updated_at"`);
        await queryRunner.query(`ALTER TABLE "records" ADD "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "records" DROP COLUMN "created_at"`);
        await queryRunner.query(`ALTER TABLE "records" ADD "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "records" DROP CONSTRAINT "UQ_5cbeb98391da651fa5ad9c3a60e"`);
        await queryRunner.query(`ALTER TABLE "records" DROP COLUMN "local_id"`);
        await queryRunner.query(`ALTER TABLE "records" ADD "local_id" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "records" ADD CONSTRAINT "records_local_id_key" UNIQUE ("local_id")`);
        await queryRunner.query(`ALTER TABLE "records" DROP COLUMN "material"`);
        await queryRunner.query(`DROP TYPE "public"."records_material_enum"`);
        await queryRunner.query(`ALTER TABLE "records" ADD "material" character varying(50)`);
        await queryRunner.query(`ALTER TABLE "records" DROP COLUMN "type"`);
        await queryRunner.query(`DROP TYPE "public"."records_type_enum"`);
        await queryRunner.query(`ALTER TABLE "records" ADD "type" character varying(50)`);
        await queryRunner.query(`ALTER TABLE "history" DROP COLUMN "created_at"`);
        await queryRunner.query(`ALTER TABLE "history" ADD "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "photos" DROP COLUMN "created_at"`);
        await queryRunner.query(`ALTER TABLE "photos" ADD "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "photos" DROP COLUMN "public_url"`);
        await queryRunner.query(`ALTER TABLE "photos" ADD "public_url" text NOT NULL`);
        await queryRunner.query(`ALTER TABLE "photos" DROP COLUMN "storage_path"`);
        await queryRunner.query(`ALTER TABLE "photos" ADD "storage_path" text NOT NULL`);
        await queryRunner.query(`ALTER TABLE "records" DROP COLUMN "turns_open"`);
        await queryRunner.query(`ALTER TABLE "records" DROP COLUMN "opening_status"`);
        await queryRunner.query(`DROP TYPE "public"."records_opening_status_enum"`);
        await queryRunner.query(`ALTER TABLE "records" DROP COLUMN "access_condition"`);
        await queryRunner.query(`DROP TYPE "public"."records_access_condition_enum"`);
        await queryRunner.query(`CREATE INDEX "idx_records_location_gist" ON "records" USING GiST ("location") `);
        await queryRunner.query(`CREATE INDEX "idx_history_record_id" ON "history" ("record_id") `);
        await queryRunner.query(`ALTER TABLE "records" ADD CONSTRAINT "records_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "history" ADD CONSTRAINT "history_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "records"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "history" ADD CONSTRAINT "history_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "photos" ADD CONSTRAINT "photos_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "records"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

}
