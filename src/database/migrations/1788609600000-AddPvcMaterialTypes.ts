import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPvcMaterialTypes1788609600000 implements MigrationInterface {
    name = 'AddPvcMaterialTypes1788609600000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Novos materiais de rede: PVC DEFOFO e PVC PBA (o 'pvc' existente passa a ser exibido como "PVC SOLDÁVEL")
        await queryRunner.query(`ALTER TYPE "public"."records_material_enum" ADD VALUE IF NOT EXISTS 'pvc_defofo'`);
        await queryRunner.query(`ALTER TYPE "public"."records_material_enum" ADD VALUE IF NOT EXISTS 'pvc_pba'`);
    }

    public async down(): Promise<void> {
        // Postgres não permite remover valores de um enum sem recriar o tipo — no-op.
    }
}
