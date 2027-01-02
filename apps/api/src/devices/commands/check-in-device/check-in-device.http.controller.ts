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
import { CheckInDeviceCommand } from './check-in-device.command';
import { CheckInDeviceRequest } from './check-in-device.request.dto';

@ApiTags('Devices')
@ApiBearerAuth()
@ApiAuthProblemResponses()
@UseGuards(ApiAuthGuard)
@Controller('devices')
export class CheckInDeviceHttpController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post(':id/check-in')
  @HttpCode(204)
  @NoPolicy('reports on one of the caller’s own devices')
  @Version('1')
  @ApiOperation({
    summary: 'Say that the device is there, and whether it can block',
    description: 'A device that says nothing for two days is reported to the guardians.',
  })
  @ApiResponse({ status: 204, description: 'Noted' })
  @ApiProblemResponse({ status: 404, description: 'No such device', code: 'DEVICE_001' })
  async checkInDevice(
    @CurrentUser('id') ownerId: string,
    @Param('id', ParseUUIDPipe) deviceId: string,
    @Body() body: CheckInDeviceRequest,
  ): Promise<void> {
    await this.commandBus.execute(new CheckInDeviceCommand({ ownerId, deviceId, ...body }));
  }
}
