import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnableRLS1000000000001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ENABLE ROW LEVEL SECURITY`);
    await queryRunner.query(`ALTER TABLE "records" ENABLE ROW LEVEL SECURITY`);
    await queryRunner.query(`ALTER TABLE "photos" ENABLE ROW LEVEL SECURITY`);
    await queryRunner.query(`ALTER TABLE "history" ENABLE ROW LEVEL SECURITY`);

    // users: qualquer técnico autenticado lê; cada um gerencia só o próprio perfil
    await queryRunner.query(`
      CREATE POLICY "users_select_authenticated" ON "users"
        FOR SELECT TO authenticated USING (true)
    `);
    await queryRunner.query(`
      CREATE POLICY "users_insert_self" ON "users"
        FOR INSERT TO authenticated WITH CHECK (auth.uid() = "id")
    `);
    await queryRunner.query(`
      CREATE POLICY "users_update_self" ON "users"
        FOR UPDATE TO authenticated USING (auth.uid() = "id")
    `);

    // records: todos os técnicos leem o mapa completo; cada um cria/edita só os seus
    await queryRunner.query(`
      CREATE POLICY "records_select_authenticated" ON "records"
        FOR SELECT TO authenticated USING (true)
    `);
    await queryRunner.query(`
      CREATE POLICY "records_insert_self" ON "records"
        FOR INSERT TO authenticated WITH CHECK (auth.uid() = "author_id")
    `);
    await queryRunner.query(`
      CREATE POLICY "records_update_own" ON "records"
        FOR UPDATE TO authenticated USING (auth.uid() = "author_id")
    `);
    await queryRunner.query(`
      CREATE POLICY "records_delete_own" ON "records"
        FOR DELETE TO authenticated USING (auth.uid() = "author_id")
    `);

    // photos: leitura pública para autenticados; escrita/exclusão apenas pelo dono do registro
    await queryRunner.query(`
      CREATE POLICY "photos_select_authenticated" ON "photos"
        FOR SELECT TO authenticated USING (true)
    `);
    await queryRunner.query(`
      CREATE POLICY "photos_insert_own_record" ON "photos"
        FOR INSERT TO authenticated WITH CHECK (
          EXISTS (
            SELECT 1 FROM "records"
            WHERE "id" = "record_id" AND "author_id" = auth.uid()
          )
        )
    `);
    await queryRunner.query(`
      CREATE POLICY "photos_delete_own_record" ON "photos"
        FOR DELETE TO authenticated USING (
          EXISTS (
            SELECT 1 FROM "records"
            WHERE "id" = "record_id" AND "author_id" = auth.uid()
          )
        )
    `);

    // history: somente leitura para autenticados; escrita feita pelo backend via service_role
    await queryRunner.query(`
      CREATE POLICY "history_select_authenticated" ON "history"
        FOR SELECT TO authenticated USING (true)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP POLICY IF EXISTS "history_select_authenticated" ON "history"`);

    await queryRunner.query(`DROP POLICY IF EXISTS "photos_delete_own_record" ON "photos"`);
    await queryRunner.query(`DROP POLICY IF EXISTS "photos_insert_own_record" ON "photos"`);
    await queryRunner.query(`DROP POLICY IF EXISTS "photos_select_authenticated" ON "photos"`);

    await queryRunner.query(`DROP POLICY IF EXISTS "records_delete_own" ON "records"`);
    await queryRunner.query(`DROP POLICY IF EXISTS "records_update_own" ON "records"`);
    await queryRunner.query(`DROP POLICY IF EXISTS "records_insert_self" ON "records"`);
    await queryRunner.query(`DROP POLICY IF EXISTS "records_select_authenticated" ON "records"`);

    await queryRunner.query(`DROP POLICY IF EXISTS "users_update_self" ON "users"`);
    await queryRunner.query(`DROP POLICY IF EXISTS "users_insert_self" ON "users"`);
    await queryRunner.query(`DROP POLICY IF EXISTS "users_select_authenticated" ON "users"`);

    await queryRunner.query(`ALTER TABLE "history" DISABLE ROW LEVEL SECURITY`);
    await queryRunner.query(`ALTER TABLE "photos" DISABLE ROW LEVEL SECURITY`);
    await queryRunner.query(`ALTER TABLE "records" DISABLE ROW LEVEL SECURITY`);
    await queryRunner.query(`ALTER TABLE "users" DISABLE ROW LEVEL SECURITY`);
  }
}
