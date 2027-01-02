import { Body, Controller, HttpCode, Post, Version } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { hashSecret } from '../../../locks/domain/secret.factory';
import { SayGoodbyeCommand } from './say-goodbye.command';
import { SayGoodbyeRequest } from './say-goodbye.request.dto';

@ApiTags('Devices')
@Controller('devices')
export class SayGoodbyeHttpController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post('goodbye')
  @HttpCode(204)
  @NoPolicy('the token names the one device that may say it')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Version('1')
  @ApiOperation({
    summary: 'Tell the guardians that the app was uninstalled',
    description: 'Called by the page the browser opens once the extension is gone.',
  })
  @ApiResponse({ status: 204, description: 'Noted, whether or not the token was known' })
  async sayGoodbye(@Body() { token }: SayGoodbyeRequest): Promise<void> {
    await this.commandBus.execute(new SayGoodbyeCommand({ goodbyeHash: hashSecret(token) }));
  }
}
