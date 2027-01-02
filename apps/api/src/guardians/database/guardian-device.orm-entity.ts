import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** A browser set up as a guardian, found by the digest of the cookie it holds. */
@Entity('guardian_device')
export class GuardianDeviceOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index('IDX_guardian_device_guardian')
  @Column({ type: 'uuid' })
  guardianId!: string;

  @Column({ type: 'varchar', length: 64, unique: true })
  tokenHash!: string;

  @Column({ type: 'varchar', length: 80, default: '' })
  label!: string;

  /** The link it accepted with, until it comes back with its cookie. */
  @Column({ type: 'varchar', length: 64, nullable: true })
  inviteHash!: string | null;

  @Column({ type: 'text', nullable: true })
  pushEndpoint!: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  pushP256dh!: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  pushAuth!: string | null;

  @Column({ type: 'timestamptz', default: () => 'now()' })
  lastSeenAt!: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
