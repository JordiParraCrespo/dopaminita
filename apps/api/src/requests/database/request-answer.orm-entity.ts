import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

/** What one guardian said to one request, and the PIN they were shown for it. */
@Entity('request_answer')
export class RequestAnswerOrmEntity {
  @PrimaryColumn({ type: 'uuid' })
  requestId!: string;

  @Index('IDX_request_answer_guardian')
  @PrimaryColumn({ type: 'uuid' })
  guardianId!: string;

  @Column({ type: 'varchar', length: 3 })
  answer!: 'yes' | 'no';

  @Column({ type: 'varchar', length: 140, default: '' })
  message!: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  pinHash!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  pinExpiresAt!: Date | null;

  @Column({ type: 'timestamptz', default: () => 'now()' })
  answeredAt!: Date;
}
