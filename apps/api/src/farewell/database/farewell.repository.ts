import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { FarewellOrmEntity } from './farewell.orm-entity';
import type { FarewellRepositoryPort } from './farewell.repository.port';

@Injectable()
export class FarewellRepository implements FarewellRepositoryPort {
  constructor(
    @InjectRepository(FarewellOrmEntity)
    private readonly repository: Repository<FarewellOrmEntity>,
  ) {}

  async remember(ownerId: string): Promise<void> {
    await this.repository.createQueryBuilder().insert().values({ ownerId }).orIgnore().execute();
  }

  async leftAt(ownerId: string): Promise<Date | null> {
    return (await this.repository.findOneBy({ ownerId }))?.leftAt ?? null;
  }
}
