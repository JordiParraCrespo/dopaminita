import { ApiAuthProblemResponses } from '@dopaminita/backend-core';
import { Body, Controller, HttpCode, Post, UseGuards, Version } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { CurrentUser } from '../../../auth/decorators/current-user.decorator';
import { ApiAuthGuard } from '../../../auth/guards/api-auth.guard';
import { createSecret } from '../../../locks/domain/secret.factory';
import { RegisteredDeviceResponseDto } from '../../dtos/registered-device.response.dto';
import { RegisterDeviceCommand } from './register-device.command';
import { RegisterDeviceRequest } from './register-device.request.dto';

@ApiTags('Devices')
@ApiBearerAuth()
@ApiAuthProblemResponses()
@UseGuards(ApiAuthGuard)
@Controller('devices')
export class RegisterDeviceHttpController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post()
  @HttpCode(200)
  @NoPolicy('adds one of the caller’s own devices')
  @Version('1')
  @ApiOperation({
    summary: 'Add the iPhone or the Chrome that does the blocking',
    description: 'The same `installId` twice is one device, with a new goodbye token.',
  })
  @ApiResponse({ status: 200, type: RegisteredDeviceResponseDto })
  async registerDevice(
    @CurrentUser('id') ownerId: string,
    @Body() body: RegisterDeviceRequest,
  ): Promise<RegisteredDeviceResponseDto> {
    const { token, hash } = createSecret();
    const id = await this.commandBus.execute<RegisterDeviceCommand, string>(
      new RegisterDeviceCommand({ ownerId, ...body, goodbyeHash: hash }),
    );
    return { id, goodbyeToken: token };
  }
}
