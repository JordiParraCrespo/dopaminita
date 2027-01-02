import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { ACTIVITY_REPOSITORY } from '../../activity.di-tokens';
import type { ActivityRepositoryPort } from '../../database/activity.repository.port';
import { type ActivityPageDto, toActivityDto } from '../../dtos/activity.response.dto';
import { ListActivityQuery } from './list-activity.query';

@QueryHandler(ListActivityQuery)
export class ListActivityQueryHandler implements IQueryHandler<ListActivityQuery, ActivityPageDto> {
  constructor(@Inject(ACTIVITY_REPOSITORY) private readonly activity: ActivityRepositoryPort) {}

  async execute({ ownerId, limit, before }: ListActivityQuery): Promise<ActivityPageDto> {
    const found = await this.activity.findNewest(ownerId, limit + 1, before);
    const items = found.slice(0, limit).map(toActivityDto);
    return { items, before: found.length > limit ? (items.at(-1)?.id ?? null) : null };
  }
}
