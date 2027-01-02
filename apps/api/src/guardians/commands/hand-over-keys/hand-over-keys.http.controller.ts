import { ApiAuthProblemResponses, ApiProblemResponse } from '@dopaminita/backend-core';
import { Controller, HttpCode, Post, UseGuards, Version } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { CurrentUser } from '../../../auth/decorators/current-user.decorator';
import { ApiAuthGuard } from '../../../auth/guards/api-auth.guard';
import { HandOverKeysCommand } from './hand-over-keys.command';

@ApiTags('Lock')
@ApiBearerAuth()
@ApiAuthProblemResponses()
@UseGuards(ApiAuthGuard)
@Controller('lock')
export class HandOverKeysHttpController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post('hand-over')
  @HttpCode(204)
  @NoPolicy('gives the caller’s own keys to their guardians')
  @Version('1')
  @ApiOperation({
    summary: 'Hand the keys to the guardians',
    description: 'Also ends an open change window early.',
  })
  @ApiResponse({ status: 204, description: 'The guardians hold the keys' })
  @ApiProblemResponse({
    status: 409,
    description: 'Nothing is blocked yet, or no guardian has accepted',
    code: 'LOCK_005',
  })
  async handOverKeys(@CurrentUser('id') ownerId: string): Promise<void> {
    await this.commandBus.execute(new HandOverKeysCommand({ ownerId }));
  }
}
