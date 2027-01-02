import { ApiProblemResponse } from '@dopaminita/backend-core';
import {
  Controller,
  Header,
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
import { createPin, pinEnd } from '../../domain/pin.factory';
import { GivenPinResponseDto } from '../../dtos/given-pin.response.dto';
import { ApproveRequestCommand } from './approve-request.command';

@ApiTags('Guardian pages')
@ApiParam({ name: 'guardianId', format: 'uuid' })
@UseGuards(GuardianGuard)
@Controller('guardian/:guardianId/requests')
export class ApproveRequestHttpController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post(':requestId/approve')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @NoPolicy('answers a request made to this guardian')
  @Version('1')
  @ApiOperation({
    summary: 'Say yes and get the PIN to read out',
    description: 'The PIN is shown this once. Asking again gives a new one and ends the last.',
  })
  @ApiResponse({ status: 200, type: GivenPinResponseDto })
  @ApiProblemResponse({ status: 401, description: 'Not set up here', code: 'GUARDIAN_006' })
  @ApiProblemResponse({ status: 404, description: 'No such guardian', code: 'GUARDIAN_001' })
  @ApiProblemResponse({ status: 404, description: 'No such request', code: 'REQUEST_001' })
  @ApiProblemResponse({ status: 409, description: 'No longer waiting', code: 'REQUEST_003' })
  async approveRequest(
    @Seated() { guardian }: SeatedGuardian,
    @Param('requestId', ParseUUIDPipe) requestId: string,
  ): Promise<GivenPinResponseDto> {
    const now = new Date();
    const pin = createPin();
    await this.commandBus.execute(
      new ApproveRequestCommand({ guardianId: guardian.id, requestId, pin, now }),
    );
    return { pin, expiresAt: pinEnd(now) };
  }
}
