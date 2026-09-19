import { MigrationInterface, QueryRunner } from "typeorm";

export class AddActsAsDischargeToRecords1789200000000 implements MigrationInterface {
    name = 'AddActsAsDischargeToRecords1789200000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Quando a válvula está totalmente fechada: indica se atua como descarga
        // da rede (true) ou está apenas fechada por manutenção (false/null).
        // Nullable — registros antigos ficam null sem quebrar nada.
        await queryRunner.query(`ALTER TABLE "records" ADD COLUMN IF NOT EXISTS "acts_as_discharge" boolean`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "records" DROP COLUMN IF EXISTS "acts_as_discharge"`);
    }
}
