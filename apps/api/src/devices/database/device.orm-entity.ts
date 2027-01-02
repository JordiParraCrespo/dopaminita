import type { DeviceKind, DeviceProtection } from '@dopaminita/shared';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';

@Entity('device')
@Unique('UQ_device_owner_install', ['ownerId', 'installId'])
@Index('IDX_device_lastSeen', ['lastSeenAt'], {
  where: `"quietAt" IS NULL AND "goneAt" IS NULL`,
})
export class DeviceOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  ownerId!: string;

  @Column({ type: 'varchar', length: 10 })
  kind!: DeviceKind;

  @Column({ type: 'varchar', length: 60 })
  name!: string;

  @Column({ type: 'uuid' })
  installId!: string;

  @Column({ type: 'varchar', length: 64, unique: true })
  goodbyeHash!: string;

  @Column({ type: 'varchar', length: 5, default: 'on' })
  protection!: DeviceProtection;

  @Column({ type: 'varchar', length: 20, default: '' })
  version!: string;

  @Column({ type: 'timestamptz', default: () => 'now()' })
  lastSeenAt!: Date;

  @Column({ type: 'timestamptz', nullable: true })
  quietAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  goneAt!: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
