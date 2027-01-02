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
import { CloseRequestCommand } from './close-request.command';

@ApiTags('Requests')
@ApiBearerAuth()
@ApiAuthProblemResponses()
@UseGuards(ApiAuthGuard)
@Controller('requests')
export class CloseRequestHttpController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post(':id/close')
  @HttpCode(204)
  @NoPolicy('locks the caller’s own things again')
  @Version('1')
  @ApiOperation({
    summary: 'Lock again before the time is up',
    description: 'Ends what the request opened. Does nothing when it is over already.',
  })
  @ApiResponse({ status: 204, description: 'Locked' })
  @ApiProblemResponse({ status: 404, description: 'No such request', code: 'REQUEST_001' })
  async closeRequest(
    @CurrentUser('id') ownerId: string,
    @Param('id', ParseUUIDPipe) requestId: string,
  ): Promise<void> {
    await this.commandBus.execute(new CloseRequestCommand({ ownerId, requestId }));
  }
}
