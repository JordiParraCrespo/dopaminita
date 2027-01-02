import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * The accounts that were deleted, by nothing but their id.
 *
 * A device keeps everything asleep while nobody is signed in on it, and nobody
 * can sign in to an account that is gone. So it asks whether that is why, and
 * only a row here says yes: an id this database does not know is no answer, or
 * one restored from an old backup would open everybody's phone.
 *
 * There is no foreign key because what it would point at is what was deleted.
 */
export class AddFarewell1798867461944 implements MigrationInterface {
  name = 'AddFarewell1798867461944';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "farewell" (
        "ownerId" uuid NOT NULL,
        "leftAt"  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_farewell" PRIMARY KEY ("ownerId")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "farewell"`);
  }
}
