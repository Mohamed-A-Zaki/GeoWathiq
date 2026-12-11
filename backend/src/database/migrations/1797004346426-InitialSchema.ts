import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates the full GeoWathiq schema: the PostGIS/pg_trgm extensions, the two
 * native enums, the asset number sequence, and the three tables with their
 * foreign keys, defaults, and indexes (SDD/DATABASE.md DB-001..DB-012).
 */
export class InitialSchema1797004346426 implements MigrationInterface {
  name = 'InitialSchema1797004346426';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "postgis"`);
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pg_trgm"`);

    await queryRunner.query(
      `CREATE TYPE "user_role" AS ENUM ('system_admin', 'viewer')`,
    );
    await queryRunner.query(
      `CREATE TYPE "asset_status" AS ENUM ('good', 'needs_maintenance', 'out_of_service')`,
    );

    await queryRunner.query(
      `CREATE SEQUENCE "asset_number_seq" AS bigint START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1`,
    );

    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL,
        "name" text NOT NULL,
        "email" text NOT NULL,
        "password_hash" text NOT NULL,
        "role" "user_role" NOT NULL,
        "must_change_password" boolean NOT NULL DEFAULT false,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_users" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uix_users_email" ON "users" ("email")`,
    );

    await queryRunner.query(`
      CREATE TABLE "asset_categories" (
        "id" uuid NOT NULL,
        "name" text NOT NULL,
        "description" text,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_asset_categories" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uix_asset_categories_name" ON "asset_categories" ("name")`,
    );

    await queryRunner.query(`
      CREATE TABLE "assets" (
        "id" uuid NOT NULL,
        "asset_number" text NOT NULL DEFAULT 'AST-' || lpad(nextval('asset_number_seq')::text, 6, '0'),
        "name" text NOT NULL,
        "category_id" uuid NOT NULL,
        "status" "asset_status" NOT NULL DEFAULT 'good',
        "location" geography(Point,4326) NOT NULL,
        "photo_path" text NOT NULL,
        "notes" text,
        "created_by_user_id" uuid NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_assets" PRIMARY KEY ("id"),
        CONSTRAINT "fk_assets_category" FOREIGN KEY ("category_id")
          REFERENCES "asset_categories"("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
        CONSTRAINT "fk_assets_created_by" FOREIGN KEY ("created_by_user_id")
          REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(
      `CREATE UNIQUE INDEX "uix_assets_asset_number" ON "assets" ("asset_number")`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_assets_category_id" ON "assets" ("category_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_assets_status" ON "assets" ("status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_assets_created_by" ON "assets" ("created_by_user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "gix_assets_location" ON "assets" USING GiST ("location")`,
    );
    await queryRunner.query(
      `CREATE INDEX "gin_assets_name_trgm" ON "assets" USING GIN ("name" gin_trgm_ops)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "gin_assets_name_trgm"`);
    await queryRunner.query(`DROP INDEX "gix_assets_location"`);
    await queryRunner.query(`DROP INDEX "ix_assets_created_by"`);
    await queryRunner.query(`DROP INDEX "ix_assets_status"`);
    await queryRunner.query(`DROP INDEX "ix_assets_category_id"`);
    await queryRunner.query(`DROP INDEX "uix_assets_asset_number"`);

    await queryRunner.query(`DROP TABLE "assets"`);

    await queryRunner.query(`DROP INDEX "uix_asset_categories_name"`);
    await queryRunner.query(`DROP TABLE "asset_categories"`);

    await queryRunner.query(`DROP INDEX "uix_users_email"`);
    await queryRunner.query(`DROP TABLE "users"`);

    await queryRunner.query(`DROP SEQUENCE "asset_number_seq"`);
    await queryRunner.query(`DROP TYPE "asset_status"`);
    await queryRunner.query(`DROP TYPE "user_role"`);
  }
}
