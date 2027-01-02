import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * A link is used up by the browser that comes back with its cookie, no longer by
 * the one that accepts: the answer to that can get lost on its way.
 */
export class KeepLinkUntilArrival1798890300000 implements MigrationInterface {
  name = 'KeepLinkUntilArrival1798890300000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "guardian_device" ADD COLUMN "inviteHash" character varying(64)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Without the column each of them would be a guardian.
    await queryRunner.query(`DELETE FROM "guardian_device" WHERE "inviteHash" IS NOT NULL`);
    await queryRunner.query(`ALTER TABLE "guardian_device" DROP COLUMN "inviteHash"`);
  }
}
