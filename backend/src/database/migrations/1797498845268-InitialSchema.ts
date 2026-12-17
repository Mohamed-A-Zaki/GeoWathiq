import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates the v2 GeoWathiq schema (SDD/DATABASE.md DB-001..DB-018): the
 * PostGIS and pg_trgm extensions, the three native enums, the asset number
 * sequence, the three tables with their foreign keys/defaults, and every named
 * index. Extensions are database-level shared objects enabled here with
 * `IF NOT EXISTS`; `down` removes the schema objects created by this migration
 * and leaves the shared extensions in place.
 */
export class InitialSchema1797498845268 implements MigrationInterface {
  name = 'InitialSchema1797498845268';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "postgis"`);
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pg_trgm"`);

    await queryRunner.query(
      `CREATE TYPE "user_role" AS ENUM ('system_admin', 'viewer')`,
    );
    await queryRunner.query(
      `CREATE TYPE "account_status" AS ENUM ('active', 'inactive')`,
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
        "username" text NOT NULL,
        "password_hash" text NOT NULL,
        "role" "user_role" NOT NULL,
        "status" "account_status" NOT NULL DEFAULT 'active',
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_users" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "asset_categories" (
        "id" uuid NOT NULL,
        "name_ar" text NOT NULL,
        "name_en" text NOT NULL,
        "description" text,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_asset_categories" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "assets" (
        "id" uuid NOT NULL,
        "asset_number" text NOT NULL DEFAULT 'AST-' || lpad(nextval('asset_number_seq')::text, 6, '0'),
        "name" text NOT NULL,
        "name_search" text NOT NULL,
        "category_id" uuid NOT NULL,
        "status" "asset_status" NOT NULL DEFAULT 'good',
        "location" geography(Point,4326) NOT NULL,
        "photo_path" text,
        "notes" text,
        "created_by_user_id" uuid NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        "deleted_at" timestamptz,
        CONSTRAINT "pk_assets" PRIMARY KEY ("id"),
        CONSTRAINT "fk_assets_category" FOREIGN KEY ("category_id")
          REFERENCES "asset_categories"("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
        CONSTRAINT "fk_assets_created_by" FOREIGN KEY ("created_by_user_id")
          REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(
      `CREATE UNIQUE INDEX "uix_users_username_lower" ON "users" (lower("username"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uix_asset_categories_name_ar" ON "asset_categories" ("name_ar")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uix_asset_categories_name_en_lower" ON "asset_categories" (lower(trim("name_en")))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uix_assets_asset_number" ON "assets" ("asset_number")`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_assets_category_id" ON "assets" ("category_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_assets_status" ON "assets" ("status") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_assets_created_at" ON "assets" ("created_at") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_assets_created_by" ON "assets" ("created_by_user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "gix_assets_location" ON "assets" USING GiST ("location") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "gin_assets_name_search_trgm" ON "assets" USING GIN ("name_search" gin_trgm_ops) WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "gin_assets_asset_number_trgm" ON "assets" USING GIN ("asset_number" gin_trgm_ops) WHERE "deleted_at" IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "gin_assets_asset_number_trgm"`);
    await queryRunner.query(`DROP INDEX "gin_assets_name_search_trgm"`);
    await queryRunner.query(`DROP INDEX "gix_assets_location"`);
    await queryRunner.query(`DROP INDEX "ix_assets_created_by"`);
    await queryRunner.query(`DROP INDEX "ix_assets_created_at"`);
    await queryRunner.query(`DROP INDEX "ix_assets_status"`);
    await queryRunner.query(`DROP INDEX "ix_assets_category_id"`);
    await queryRunner.query(`DROP INDEX "uix_assets_asset_number"`);

    await queryRunner.query(`DROP TABLE "assets"`);

    await queryRunner.query(`DROP INDEX "uix_asset_categories_name_en_lower"`);
    await queryRunner.query(`DROP INDEX "uix_asset_categories_name_ar"`);
    await queryRunner.query(`DROP TABLE "asset_categories"`);

    await queryRunner.query(`DROP INDEX "uix_users_username_lower"`);
    await queryRunner.query(`DROP TABLE "users"`);

    await queryRunner.query(`DROP SEQUENCE "asset_number_seq"`);
    await queryRunner.query(`DROP TYPE "asset_status"`);
    await queryRunner.query(`DROP TYPE "account_status"`);
    await queryRunner.query(`DROP TYPE "user_role"`);
  }
}
