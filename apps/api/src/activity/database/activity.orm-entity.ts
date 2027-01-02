import type { ActivityType } from '@dopaminita/shared';
import { Column, Entity, Index, PrimaryColumn } from 'typeorm';
import type { ActivityData } from '../domain/activity.types';

/** Something that happened to a lock. Keyed by its event, so a second delivery adds nothing. */
@Entity('activity')
@Index('IDX_activity_owner', ['ownerId', 'createdAt', 'id'])
export class ActivityOrmEntity {
  @PrimaryColumn({ type: 'uuid' })
  id!: string;

  @Column({ type: 'uuid' })
  ownerId!: string;

  @Column({ type: 'varchar', length: 40 })
  type!: ActivityType;

  @Column({ type: 'jsonb', default: {} })
  data!: ActivityData;

  @Column({ type: 'timestamptz', default: () => 'now()' })
  createdAt!: Date;
}
