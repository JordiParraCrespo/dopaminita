import { ApiAuthProblemResponses, ApiProblemResponse } from '@dopaminita/backend-core';
import {
  Controller,
  Delete,
  HttpCode,
  Param,
  ParseUUIDPipe,
  UseGuards,
  Version,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { CurrentUser } from '../../../auth/decorators/current-user.decorator';
import { ApiAuthGuard } from '../../../auth/guards/api-auth.guard';
import { RemoveDeviceCommand } from './remove-device.command';

@ApiTags('Devices')
@ApiBearerAuth()
@ApiAuthProblemResponses()
@UseGuards(ApiAuthGuard)
@Controller('devices')
export class RemoveDeviceHttpController {
  constructor(private readonly commandBus: CommandBus) {}

  @Delete(':id')
  @HttpCode(204)
  @NoPolicy('removes one of the caller’s own devices')
  @Version('1')
  @ApiOperation({
    summary: 'Take a device off the list',
    description:
      'Needs an open change window while the guardians hold the keys, unless it was uninstalled.',
  })
  @ApiResponse({ status: 204, description: 'No longer on the list' })
  @ApiProblemResponse({ status: 404, description: 'No such device', code: 'DEVICE_001' })
  @ApiProblemResponse({ status: 423, description: 'The rules are locked', code: 'LOCK_001' })
  async removeDevice(
    @CurrentUser('id') ownerId: string,
    @Param('id', ParseUUIDPipe) deviceId: string,
  ): Promise<void> {
    await this.commandBus.execute(new RemoveDeviceCommand({ ownerId, deviceId }));
  }
}
