import { ApiAuthProblemResponses, ApiProblemResponse } from '@dopaminita/backend-core';
import {
  Controller,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
  Version,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { CurrentUser } from '../../../auth/decorators/current-user.decorator';
import { ApiAuthGuard } from '../../../auth/guards/api-auth.guard';
import { NudgeRequestCommand } from './nudge-request.command';

@ApiTags('Requests')
@ApiBearerAuth()
@ApiAuthProblemResponses()
@UseGuards(ApiAuthGuard)
@Controller('requests')
export class NudgeRequestHttpController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post(':id/nudge')
  @HttpCode(204)
  @NoPolicy('reminds the caller’s own guardians')
  @Version('1')
  @ApiOperation({ summary: 'Remind the guardians', description: 'At most once every 10 minutes.' })
  @ApiResponse({ status: 204, description: 'Reminded' })
  @ApiProblemResponse({ status: 409, description: 'No longer waiting', code: 'REQUEST_003' })
  @ApiProblemResponse({ status: 429, description: 'Reminded a moment ago', code: 'REQUEST_007' })
  @ApiProblemResponse({ status: 404, description: 'No such request', code: 'REQUEST_001' })
  async nudgeRequest(
    @CurrentUser('id') ownerId: string,
    @Param('id', ParseUUIDPipe) requestId: string,
  ): Promise<void> {
    await this.commandBus.execute(new NudgeRequestCommand({ ownerId, requestId }));
  }
}
