import { Module, type Provider } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BlockMapper } from './block.mapper';
import { CreateBlockCommandHandler } from './commands/create-block/create-block.command-handler';
import { CreateBlockHttpController } from './commands/create-block/create-block.http.controller';
import { DeleteBlockCommandHandler } from './commands/delete-block/delete-block.command-handler';
import { DeleteBlockHttpController } from './commands/delete-block/delete-block.http.controller';
import { TurnOffLockCommandHandler } from './commands/turn-off-lock/turn-off-lock.command-handler';
import { TurnOffLockHttpController } from './commands/turn-off-lock/turn-off-lock.http.controller';
import { UpdateBlockCommandHandler } from './commands/update-block/update-block.command-handler';
import { UpdateBlockHttpController } from './commands/update-block/update-block.http.controller';
import { BlockOrmEntity } from './database/block.orm-entity';
import { BlockRepository } from './database/block.repository';
import { LockOrmEntity } from './database/lock.orm-entity';
import { LockRepository } from './database/lock.repository';
import { KeyedHashAdapter } from './infrastructure/keyed-hash.adapter';
import { LockMapper } from './lock.mapper';
import { BLOCK_REPOSITORY, KEYED_HASH, LOCK_REPOSITORY } from './locks.di-tokens';

const commandHandlers: Provider[] = [
  CreateBlockCommandHandler,
  UpdateBlockCommandHandler,
  DeleteBlockCommandHandler,
  TurnOffLockCommandHandler,
];

const adapters: Provider[] = [
  { provide: LOCK_REPOSITORY, useClass: LockRepository },
  { provide: BLOCK_REPOSITORY, useClass: BlockRepository },
  { provide: KEYED_HASH, useClass: KeyedHashAdapter },
];

/** What is blocked, and whether the person may loosen it. */
@Module({
  imports: [CqrsModule, TypeOrmModule.forFeature([LockOrmEntity, BlockOrmEntity])],
  controllers: [
    CreateBlockHttpController,
    UpdateBlockHttpController,
    DeleteBlockHttpController,
    TurnOffLockHttpController,
  ],
  providers: [...commandHandlers, ...adapters, LockMapper, BlockMapper],
  exports: [LOCK_REPOSITORY, BLOCK_REPOSITORY, KEYED_HASH],
})
export class LocksModule {}
