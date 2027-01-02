import { ApiAuthProblemResponses } from '@dopaminita/backend-core';
import { Controller, Get, Query, UseGuards, Version } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { CurrentUser } from '../../../auth/decorators/current-user.decorator';
import { ApiAuthGuard } from '../../../auth/guards/api-auth.guard';
import { ActivityPageDto } from '../../dtos/activity.response.dto';
import { ListActivityQuery } from './list-activity.query';
import { ListActivityRequest } from './list-activity.request.dto';

@ApiTags('Activity')
@ApiBearerAuth()
@ApiAuthProblemResponses()
@UseGuards(ApiAuthGuard)
@Controller('activity')
export class ListActivityHttpController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get()
  @NoPolicy('the caller’s own activity')
  @Version('1')
  @ApiOperation({ summary: 'What happened to the lock, newest first' })
  @ApiResponse({ status: 200, type: ActivityPageDto })
  listActivity(
    @CurrentUser('id') ownerId: string,
    @Query() { limit, before }: ListActivityRequest,
  ): Promise<ActivityPageDto> {
    return this.queryBus.execute(new ListActivityQuery(ownerId, limit, before));
  }
}
