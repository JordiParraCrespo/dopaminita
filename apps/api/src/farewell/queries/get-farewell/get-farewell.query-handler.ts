import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type { FarewellRepositoryPort } from '../../database/farewell.repository.port';
import type { FarewellResponseDto } from '../../dtos/farewell.response.dto';
import { FAREWELL_REPOSITORY } from '../../farewell.di-tokens';
import { GetFarewellQuery } from './get-farewell.query';

@QueryHandler(GetFarewellQuery)
export class GetFarewellQueryHandler
  implements IQueryHandler<GetFarewellQuery, FarewellResponseDto>
{
  constructor(@Inject(FAREWELL_REPOSITORY) private readonly farewells: FarewellRepositoryPort) {}

  async execute({ ownerId }: GetFarewellQuery): Promise<FarewellResponseDto> {
    return { leftAt: await this.farewells.leftAt(ownerId) };
  }
}
