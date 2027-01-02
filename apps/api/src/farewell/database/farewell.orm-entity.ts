import { Column, Entity, PrimaryColumn } from 'typeorm';

/** An account that was deleted. Its id is all that is left of it. */
@Entity('farewell')
export class FarewellOrmEntity {
  @PrimaryColumn({ type: 'uuid' })
  ownerId!: string;

  @Column({ type: 'timestamptz', default: () => 'now()' })
  leftAt!: Date;
}
