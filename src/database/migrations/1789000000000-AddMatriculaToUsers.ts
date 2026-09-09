import { MigrationInterface, QueryRunner } from "typeorm";

export class AddMatriculaToUsers1789000000000 implements MigrationInterface {
    name = 'AddMatriculaToUsers1789000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Matrícula interna da empresa: única entre usuários. NULLs permitidos
        // (múltiplos) para não quebrar contas já existentes sem matrícula.
        await queryRunner.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "matricula" character varying(30)`);
        await queryRunner.query(`CREATE UNIQUE INDEX IF NOT EXISTS "users_matricula_unique" ON "users" ("matricula") WHERE "matricula" IS NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX IF EXISTS "users_matricula_unique"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "matricula"`);
    }
}
