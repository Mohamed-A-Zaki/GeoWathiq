import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates the AI assistant schema (SDD/DATABASE.md DB-019..DB-022): the three
 * assistant enums, the four tables with their defaults, checks, foreign keys,
 * and delete actions, and every named index including the partial unique
 * indexes for one pending action per conversation and one conversation per
 * mapped OpenCode session. No seed rows and no business audit table are
 * created (DB-023). `down` removes only the objects created by this migration.
 */
export class AssistantSchema1798135233217 implements MigrationInterface {
  name = 'AssistantSchema1798135233217';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "assistant_message_kind" AS ENUM ('user_message', 'assistant_message', 'proposal', 'confirmation', 'cancellation', 'result', 'error')`,
    );
    await queryRunner.query(
      `CREATE TYPE "assistant_action_type" AS ENUM ('asset_create', 'asset_update', 'asset_status_change', 'asset_soft_delete', 'category_create', 'category_update', 'category_delete')`,
    );
    await queryRunner.query(
      `CREATE TYPE "assistant_pending_action_status" AS ENUM ('pending', 'executed', 'failed', 'cancelled', 'superseded', 'expired')`,
    );

    await queryRunner.query(`
      CREATE TABLE "assistant_conversations" (
        "id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "title" text NOT NULL,
        "opencode_session_id" text,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_assistant_conversations" PRIMARY KEY ("id"),
        CONSTRAINT "chk_assistant_conversations_title" CHECK (char_length(btrim("title")) BETWEEN 1 AND 100),
        CONSTRAINT "fk_assistant_conversations_user" FOREIGN KEY ("user_id")
          REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "assistant_pending_actions" (
        "id" uuid NOT NULL,
        "conversation_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "operation" "assistant_action_type" NOT NULL,
        "target_id" uuid,
        "payload" jsonb NOT NULL,
        "summary" text NOT NULL,
        "status" "assistant_pending_action_status" NOT NULL DEFAULT 'pending',
        "result" jsonb,
        "failure_reason" text,
        "expires_at" timestamptz NOT NULL DEFAULT (now() + interval '30 minutes'),
        "resolved_at" timestamptz,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_assistant_pending_actions" PRIMARY KEY ("id"),
        CONSTRAINT "fk_assistant_pending_actions_conversation" FOREIGN KEY ("conversation_id")
          REFERENCES "assistant_conversations"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "fk_assistant_pending_actions_user" FOREIGN KEY ("user_id")
          REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "assistant_messages" (
        "id" uuid NOT NULL,
        "conversation_id" uuid NOT NULL,
        "seq" bigint NOT NULL GENERATED ALWAYS AS IDENTITY,
        "kind" "assistant_message_kind" NOT NULL,
        "content" text NOT NULL DEFAULT '',
        "metadata" jsonb,
        "pending_action_id" uuid,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_assistant_messages" PRIMARY KEY ("id"),
        CONSTRAINT "uix_assistant_messages_seq" UNIQUE ("seq"),
        CONSTRAINT "fk_assistant_messages_conversation" FOREIGN KEY ("conversation_id")
          REFERENCES "assistant_conversations"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "fk_assistant_messages_pending_action" FOREIGN KEY ("pending_action_id")
          REFERENCES "assistant_pending_actions"("id") ON DELETE SET NULL ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "assistant_memories" (
        "user_id" uuid NOT NULL,
        "summary" text NOT NULL DEFAULT '',
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_assistant_memories" PRIMARY KEY ("user_id"),
        CONSTRAINT "fk_assistant_memories_user" FOREIGN KEY ("user_id")
          REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(
      `CREATE INDEX "ix_assistant_conversations_user_updated" ON "assistant_conversations" ("user_id", "updated_at" DESC)`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uix_assistant_conversations_opencode_session" ON "assistant_conversations" ("opencode_session_id") WHERE "opencode_session_id" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_assistant_conversations_user_id" ON "assistant_conversations" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_assistant_messages_conversation_seq" ON "assistant_messages" ("conversation_id", "seq")`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_assistant_messages_pending_action_id" ON "assistant_messages" ("pending_action_id") WHERE "pending_action_id" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uix_assistant_pending_actions_one_pending" ON "assistant_pending_actions" ("conversation_id") WHERE "status" = 'pending'`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_assistant_pending_actions_user_status" ON "assistant_pending_actions" ("user_id", "status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_assistant_pending_actions_conversation_id" ON "assistant_pending_actions" ("conversation_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "ix_assistant_pending_actions_expires_at" ON "assistant_pending_actions" ("expires_at") WHERE "status" = 'pending'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "ix_assistant_pending_actions_expires_at"`,
    );
    await queryRunner.query(
      `DROP INDEX "ix_assistant_pending_actions_conversation_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "ix_assistant_pending_actions_user_status"`,
    );
    await queryRunner.query(
      `DROP INDEX "uix_assistant_pending_actions_one_pending"`,
    );
    await queryRunner.query(
      `DROP INDEX "ix_assistant_messages_pending_action_id"`,
    );
    await queryRunner.query(
      `DROP INDEX "ix_assistant_messages_conversation_seq"`,
    );
    await queryRunner.query(`DROP INDEX "ix_assistant_conversations_user_id"`);
    await queryRunner.query(
      `DROP INDEX "uix_assistant_conversations_opencode_session"`,
    );
    await queryRunner.query(
      `DROP INDEX "ix_assistant_conversations_user_updated"`,
    );

    await queryRunner.query(`DROP TABLE "assistant_messages"`);
    await queryRunner.query(`DROP TABLE "assistant_pending_actions"`);
    await queryRunner.query(`DROP TABLE "assistant_memories"`);
    await queryRunner.query(`DROP TABLE "assistant_conversations"`);

    await queryRunner.query(`DROP TYPE "assistant_pending_action_status"`);
    await queryRunner.query(`DROP TYPE "assistant_action_type"`);
    await queryRunner.query(`DROP TYPE "assistant_message_kind"`);
  }
}
