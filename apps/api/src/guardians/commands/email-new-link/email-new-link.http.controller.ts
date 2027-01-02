import { Body, Controller, HttpCode, Post, Version } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { EmailNewLinkCommand } from './email-new-link.command';
import { EmailNewLinkRequest } from './email-new-link.request.dto';

@ApiTags('Guardian pages')
@Controller('invites')
export class EmailNewLinkHttpController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post('lost')
  @HttpCode(202)
  @NoPolicy('sends a link to the guardian’s own address, whoever asks')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Version('1')
  @ApiOperation({
    summary: 'Email a guardian a new link',
    description: 'Always answers the same, so it tells nobody whether a guardian left an address.',
  })
  @ApiResponse({ status: 202, description: 'Sent, if that guardian left an address' })
  async emailNewLink(@Body() { guardianId }: EmailNewLinkRequest): Promise<void> {
    await this.commandBus.execute(new EmailNewLinkCommand({ guardianId }));
  }
}
