import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAddressToRecords1000000000002 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "records" ADD COLUMN IF NOT EXISTS "address" TEXT`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "records" DROP COLUMN IF EXISTS "address"`);
  }
}
