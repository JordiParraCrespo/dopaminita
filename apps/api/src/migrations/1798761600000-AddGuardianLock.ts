import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Everything the product keeps: a person's lock and what it blocks, the
 * guardians who hold its keys, the requests they answer, the devices that do
 * the blocking and what happened along the way.
 *
 * `request` has a partial unique index because a person has one request in the
 * air at a time: two at once would be two PINs for one guardian to mix up.
 * `request.blocks` is a copy of the names as they were asked for, so a request
 * still reads right after its block is renamed or deleted.
 */
export class AddGuardianLock1798761600000 implements MigrationInterface {
  name = 'AddGuardianLock1798761600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "lock" (
        "ownerId"      uuid NOT NULL,
        "lockedAt"     TIMESTAMP WITH TIME ZONE,
        "changesUntil" TIMESTAMP WITH TIME ZONE,
        "createdAt"    TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt"    TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_lock" PRIMARY KEY ("ownerId"),
        CONSTRAINT "FK_lock_user" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "block" (
        "id"        uuid NOT NULL DEFAULT gen_random_uuid(),
        "ownerId"   uuid NOT NULL,
        "name"      character varying(60) NOT NULL,
        "service"   character varying(20) NOT NULL,
        "domains"   text[] NOT NULL DEFAULT '{}',
        "onPhone"   boolean NOT NULL DEFAULT false,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_block" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_block_name" CHECK (char_length("name") > 0),
        CONSTRAINT "FK_block_user" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_block_owner" ON "block" ("ownerId", "createdAt")`);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_block_owner_service" ON "block" ("ownerId", "service")
      WHERE "service" <> 'custom'
    `);

    await queryRunner.query(`
      CREATE TABLE "guardian" (
        "id"              uuid NOT NULL DEFAULT gen_random_uuid(),
        "ownerId"         uuid NOT NULL,
        "name"            character varying(40) NOT NULL,
        "character"       character varying(20) NOT NULL,
        "locale"          character varying(10) NOT NULL DEFAULT 'en',
        "email"           character varying(254),
        "inviteHash"      character varying(64),
        "inviteExpiresAt" TIMESTAMP WITH TIME ZONE,
        "joinedAt"        TIMESTAMP WITH TIME ZONE,
        "createdAt"       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt"       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_guardian" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_guardian_inviteHash" UNIQUE ("inviteHash"),
        CONSTRAINT "CHK_guardian_name" CHECK (char_length("name") > 0),
        CONSTRAINT "CHK_guardian_invite" CHECK (num_nonnulls("inviteHash", "inviteExpiresAt") <> 1),
        CONSTRAINT "FK_guardian_user" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_guardian_owner" ON "guardian" ("ownerId", "createdAt")`,
    );

    await queryRunner.query(`
      CREATE TABLE "guardian_device" (
        "id"           uuid NOT NULL DEFAULT gen_random_uuid(),
        "guardianId"   uuid NOT NULL,
        "tokenHash"    character varying(64) NOT NULL,
        "label"        character varying(80) NOT NULL DEFAULT '',
        "pushEndpoint" text,
        "pushP256dh"   character varying(200),
        "pushAuth"     character varying(100),
        "lastSeenAt"   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "createdAt"    TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_guardian_device" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_guardian_device_tokenHash" UNIQUE ("tokenHash"),
        CONSTRAINT "CHK_guardian_device_push"
          CHECK (num_nonnulls("pushEndpoint", "pushP256dh", "pushAuth") IN (0, 3)),
        CONSTRAINT "FK_guardian_device_guardian"
          FOREIGN KEY ("guardianId") REFERENCES "guardian"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_guardian_device_guardian" ON "guardian_device" ("guardianId")`,
    );

    await queryRunner.query(`
      CREATE TABLE "request" (
        "id"           uuid NOT NULL DEFAULT gen_random_uuid(),
        "ownerId"      uuid NOT NULL,
        "kind"         character varying(10) NOT NULL,
        "blocks"       jsonb NOT NULL DEFAULT '[]',
        "minutes"      integer NOT NULL,
        "reason"       character varying(280) NOT NULL DEFAULT '',
        "source"       character varying(10) NOT NULL,
        "status"       character varying(10) NOT NULL DEFAULT 'waiting',
        "aloneAt"      TIMESTAMP WITH TIME ZONE NOT NULL,
        "openedAt"     TIMESTAMP WITH TIME ZONE,
        "openedBy"     character varying(10),
        "endsAt"       TIMESTAMP WITH TIME ZONE,
        "closedAt"     TIMESTAMP WITH TIME ZONE,
        "nudgedAt"     TIMESTAMP WITH TIME ZONE,
        "wrongPins"    integer NOT NULL DEFAULT 0,
        "createdAt"    TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt"    TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_request" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_request_kind" CHECK ("kind" IN ('open', 'change')),
        CONSTRAINT "CHK_request_status"
          CHECK ("status" IN ('waiting', 'opened', 'declined', 'cancelled')),
        CONSTRAINT "CHK_request_minutes" CHECK ("minutes" BETWEEN 1 AND 1440),
        CONSTRAINT "CHK_request_opened"
          CHECK (("status" = 'opened') = (num_nonnulls("openedAt", "openedBy", "endsAt") = 3)),
        CONSTRAINT "CHK_request_window" CHECK ("endsAt" IS NULL OR "endsAt" > "openedAt"),
        CONSTRAINT "FK_request_user" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_request_owner" ON "request" ("ownerId", "createdAt" DESC)`,
    );
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_request_owner_waiting" ON "request" ("ownerId")
      WHERE "status" = 'waiting'
    `);

    await queryRunner.query(`
      CREATE TABLE "request_answer" (
        "requestId"    uuid NOT NULL,
        "guardianId"   uuid NOT NULL,
        "answer"       character varying(3) NOT NULL,
        "message"      character varying(140) NOT NULL DEFAULT '',
        "pinHash"      character varying(64),
        "pinExpiresAt" TIMESTAMP WITH TIME ZONE,
        "answeredAt"   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_request_answer" PRIMARY KEY ("requestId", "guardianId"),
        CONSTRAINT "CHK_request_answer_answer" CHECK ("answer" IN ('yes', 'no')),
        CONSTRAINT "CHK_request_answer_pin" CHECK (num_nonnulls("pinHash", "pinExpiresAt") <> 1),
        CONSTRAINT "FK_request_answer_request"
          FOREIGN KEY ("requestId") REFERENCES "request"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_request_answer_guardian"
          FOREIGN KEY ("guardianId") REFERENCES "guardian"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_request_answer_guardian" ON "request_answer" ("guardianId")`,
    );

    await queryRunner.query(`
      CREATE TABLE "device" (
        "id"          uuid NOT NULL DEFAULT gen_random_uuid(),
        "ownerId"     uuid NOT NULL,
        "kind"        character varying(10) NOT NULL,
        "name"        character varying(60) NOT NULL,
        "installId"   uuid NOT NULL,
        "goodbyeHash" character varying(64) NOT NULL,
        "protection"  character varying(5) NOT NULL DEFAULT 'on',
        "version"     character varying(20) NOT NULL DEFAULT '',
        "lastSeenAt"  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "quietAt"     TIMESTAMP WITH TIME ZONE,
        "goneAt"      TIMESTAMP WITH TIME ZONE,
        "createdAt"   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt"   TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_device" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_device_owner_install" UNIQUE ("ownerId", "installId"),
        CONSTRAINT "UQ_device_goodbyeHash" UNIQUE ("goodbyeHash"),
        CONSTRAINT "CHK_device_kind" CHECK ("kind" IN ('iphone', 'chrome')),
        CONSTRAINT "CHK_device_protection" CHECK ("protection" IN ('on', 'off')),
        CONSTRAINT "FK_device_user" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_device_lastSeen" ON "device" ("lastSeenAt")
      WHERE "quietAt" IS NULL AND "goneAt" IS NULL
    `);

    await queryRunner.query(`
      CREATE TABLE "activity" (
        "id"        uuid NOT NULL,
        "ownerId"   uuid NOT NULL,
        "type"      character varying(40) NOT NULL,
        "data"      jsonb NOT NULL DEFAULT '{}',
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_activity" PRIMARY KEY ("id"),
        CONSTRAINT "FK_activity_user" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_activity_owner" ON "activity" ("ownerId", "createdAt" DESC, "id" DESC)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const table of [
      'activity',
      'device',
      'request_answer',
      'request',
      'guardian_device',
      'guardian',
      'block',
      'lock',
    ]) {
      await queryRunner.query(`DROP TABLE "${table}"`);
    }
  }
}
