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
import { CancelRequestCommand } from './cancel-request.command';

@ApiTags('Requests')
@ApiBearerAuth()
@ApiAuthProblemResponses()
@UseGuards(ApiAuthGuard)
@Controller('requests')
export class CancelRequestHttpController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post(':id/cancel')
  @HttpCode(204)
  @NoPolicy('takes back the caller’s own request')
  @Version('1')
  @ApiOperation({ summary: 'Take a request back' })
  @ApiResponse({ status: 204, description: 'The guardians are no longer asked' })
  @ApiProblemResponse({ status: 409, description: 'No longer waiting', code: 'REQUEST_003' })
  @ApiProblemResponse({ status: 404, description: 'No such request', code: 'REQUEST_001' })
  async cancelRequest(
    @CurrentUser('id') ownerId: string,
    @Param('id', ParseUUIDPipe) requestId: string,
  ): Promise<void> {
    await this.commandBus.execute(new CancelRequestCommand({ ownerId, requestId }));
  }
}
