import { ApiProblemResponse } from '@dopaminita/backend-core';
import { Body, Controller, HttpCode, Put, UseGuards, Version } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { Seated } from '../../decorators/seated-guardian.decorator';
import { GuardianGuard, type SeatedGuardian } from '../../guards/guardian.guard';
import { SavePushCommand } from './save-push.command';
import { SavePushRequest } from './save-push.request.dto';

@ApiTags('Guardian pages')
@ApiParam({ name: 'guardianId', format: 'uuid' })
@UseGuards(GuardianGuard)
@Controller('guardian/:guardianId')
export class SavePushHttpController {
  constructor(private readonly commandBus: CommandBus) {}

  @Put('push')
  @HttpCode(204)
  @NoPolicy('the guardian’s own browser')
  @Version('1')
  @ApiOperation({ summary: 'Send this browser a notification when the owner asks for something' })
  @ApiResponse({ status: 204, description: 'Notifications are on here' })
  @ApiProblemResponse({ status: 401, description: 'Not set up here', code: 'GUARDIAN_006' })
  @ApiProblemResponse({ status: 404, description: 'No such guardian', code: 'GUARDIAN_001' })
  async savePush(
    @Seated() { guardian, device }: SeatedGuardian,
    @Body() subscription: SavePushRequest,
  ): Promise<void> {
    await this.commandBus.execute(
      new SavePushCommand({ guardianId: guardian.id, deviceId: device.id, subscription }),
    );
  }
}
