import { ApiAuthProblemResponses, ApiProblemResponse } from '@dopaminita/backend-core';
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
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { CurrentUser } from '../../../auth/decorators/current-user.decorator';
import { ApiAuthGuard } from '../../../auth/guards/api-auth.guard';
import { OpenRequestCommand } from './open-request.command';
import { OpenRequestRequest } from './open-request.request.dto';

@ApiTags('Requests')
@ApiBearerAuth()
@ApiAuthProblemResponses()
@UseGuards(ApiAuthGuard)
@Controller('requests')
export class OpenRequestHttpController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post(':id/open')
  @HttpCode(204)
  @NoPolicy('opens the caller’s own request')
  @Version('1')
  @ApiOperation({
    summary: 'Open with a guardian’s PIN',
    description:
      'Without a PIN it opens only a request nobody answered for a day. A wrong PIN answers with `attemptsLeft`; at none left, every PIN of the request stops working and a guardian has to give a new one.',
  })
  @ApiResponse({ status: 204, description: 'Open' })
  @ApiProblemResponse({ status: 403, description: 'Not the PIN', code: 'REQUEST_004' })
  @ApiProblemResponse({ status: 403, description: 'Only a PIN opens it now', code: 'REQUEST_006' })
  @ApiProblemResponse({ status: 404, description: 'No such request', code: 'REQUEST_001' })
  @ApiProblemResponse({ status: 409, description: 'No longer waiting', code: 'REQUEST_003' })
  @ApiProblemResponse({ status: 409, description: 'No PIN is good', code: 'REQUEST_005' })
  async openRequest(
    @CurrentUser('id') ownerId: string,
    @Param('id', ParseUUIDPipe) requestId: string,
    @Body() { pin }: OpenRequestRequest,
  ): Promise<void> {
    await this.commandBus.execute(new OpenRequestCommand({ ownerId, requestId, pin }));
  }
}
