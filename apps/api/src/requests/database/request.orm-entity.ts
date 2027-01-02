import type { RequestKind, RequestSource, RequestStatus } from '@dopaminita/shared';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { RequestedBlock } from '../domain/request.entity';

@Entity('request')
@Index('UQ_request_owner_waiting', ['ownerId'], { unique: true, where: `"status" = 'waiting'` })
export class RequestOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  ownerId!: string;

  @Column({ type: 'varchar', length: 10 })
  kind!: RequestKind;

  @Column({ type: 'jsonb', default: [] })
  blocks!: RequestedBlock[];

  @Column({ type: 'integer' })
  minutes!: number;

  @Column({ type: 'varchar', length: 280, default: '' })
  reason!: string;

  @Column({ type: 'varchar', length: 10 })
  source!: RequestSource;

  @Column({ type: 'varchar', length: 10, default: 'waiting' })
  status!: RequestStatus;

  @Column({ type: 'timestamptz' })
  aloneAt!: Date;

  @Column({ type: 'timestamptz', nullable: true })
  openedAt!: Date | null;

  @Column({ type: 'varchar', length: 10, nullable: true })
  openedBy!: 'pin' | 'wait' | null;

  @Column({ type: 'timestamptz', nullable: true })
  endsAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  closedAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  nudgedAt!: Date | null;

  @Column({ type: 'integer', default: 0 })
  wrongPins!: number;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
