import { ApiProblemResponse } from '@dopaminita/backend-core';
import { Controller, Delete, HttpCode, UseGuards, Version } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { Seated } from '../../decorators/seated-guardian.decorator';
import { GuardianGuard, type SeatedGuardian } from '../../guards/guardian.guard';
import { ForgetPushCommand } from './forget-push.command';

@ApiTags('Guardian pages')
@ApiParam({ name: 'guardianId', format: 'uuid' })
@UseGuards(GuardianGuard)
@Controller('guardian/:guardianId')
export class ForgetPushHttpController {
  constructor(private readonly commandBus: CommandBus) {}

  @Delete('push')
  @HttpCode(204)
  @NoPolicy('the guardian’s own browser')
  @Version('1')
  @ApiOperation({ summary: 'Stop sending this browser notifications' })
  @ApiResponse({ status: 204, description: 'Notifications are off here' })
  @ApiProblemResponse({ status: 401, description: 'Not set up here', code: 'GUARDIAN_006' })
  @ApiProblemResponse({ status: 404, description: 'No such guardian', code: 'GUARDIAN_001' })
  async forgetPush(@Seated() { device }: SeatedGuardian): Promise<void> {
    await this.commandBus.execute(new ForgetPushCommand({ deviceId: device.id }));
  }
}
