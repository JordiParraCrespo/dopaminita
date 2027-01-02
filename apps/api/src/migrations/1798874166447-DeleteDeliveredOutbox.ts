import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * A delivered message is deleted now, and there is nothing to say when of one
 * that is not there. Those that were kept go too: they name people who may have
 * deleted their account since.
 */
export class DeleteDeliveredOutbox1798874166447 implements MigrationInterface {
  name = 'DeleteDeliveredOutbox1798874166447';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM "outbox_message" WHERE "status" = 'processed'`);
    await queryRunner.query(`ALTER TABLE "outbox_message" DROP COLUMN "processedAt"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "outbox_message" ADD COLUMN "processedAt" TIMESTAMP WITH TIME ZONE`,
    );
  }
}
