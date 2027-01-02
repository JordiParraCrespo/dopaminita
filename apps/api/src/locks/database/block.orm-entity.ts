import type { BlockService } from '@dopaminita/shared';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('block')
@Index('IDX_block_owner', ['ownerId', 'createdAt'])
@Index('UQ_block_owner_service', ['ownerId', 'service'], {
  unique: true,
  where: `"service" <> 'custom'`,
})
export class BlockOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  ownerId!: string;

  @Column({ type: 'varchar', length: 60 })
  name!: string;

  @Column({ type: 'varchar', length: 20 })
  service!: BlockService;

  @Column({ type: 'text', array: true, default: '{}' })
  domains!: string[];

  @Column({ type: 'boolean', default: false })
  onPhone!: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
