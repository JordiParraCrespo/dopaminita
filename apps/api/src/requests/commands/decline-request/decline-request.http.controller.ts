import { ApiProblemResponse } from '@dopaminita/backend-core';
import {
  Body,
  Controller,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
  Version,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { Seated } from '../../../guardians/decorators/seated-guardian.decorator';
import { GuardianGuard, type SeatedGuardian } from '../../../guardians/guards/guardian.guard';
import { DeclineRequestCommand } from './decline-request.command';
import { DeclineRequestRequest } from './decline-request.request.dto';

@ApiTags('Guardian pages')
@ApiParam({ name: 'guardianId', format: 'uuid' })
@UseGuards(GuardianGuard)
@Controller('guardian/:guardianId/requests')
export class DeclineRequestHttpController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post(':requestId/decline')
  @HttpCode(204)
  @NoPolicy('answers a request made to this guardian')
  @Version('1')
  @ApiOperation({
    summary: 'Say no',
    description: 'The request ends once every guardian has said no.',
  })
  @ApiResponse({ status: 204, description: 'Said no' })
  @ApiProblemResponse({ status: 401, description: 'Not set up here', code: 'GUARDIAN_006' })
  @ApiProblemResponse({ status: 404, description: 'No such guardian', code: 'GUARDIAN_001' })
  @ApiProblemResponse({ status: 404, description: 'No such request', code: 'REQUEST_001' })
  @ApiProblemResponse({ status: 409, description: 'No longer waiting', code: 'REQUEST_003' })
  async declineRequest(
    @Seated() { guardian }: SeatedGuardian,
    @Param('requestId', ParseUUIDPipe) requestId: string,
    @Body() { message }: DeclineRequestRequest,
  ): Promise<void> {
    await this.commandBus.execute(
      new DeclineRequestCommand({ guardianId: guardian.id, requestId, message }),
    );
  }
}
