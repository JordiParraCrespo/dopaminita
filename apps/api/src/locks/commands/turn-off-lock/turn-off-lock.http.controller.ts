import { ApiAuthProblemResponses, ApiProblemResponse } from '@dopaminita/backend-core';
import { Controller, Delete, HttpCode, UseGuards, Version } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { CurrentUser } from '../../../auth/decorators/current-user.decorator';
import { ApiAuthGuard } from '../../../auth/guards/api-auth.guard';
import { TurnOffLockCommand } from './turn-off-lock.command';

@ApiTags('Lock')
@ApiBearerAuth()
@ApiAuthProblemResponses()
@UseGuards(ApiAuthGuard)
@Controller('lock')
export class TurnOffLockHttpController {
  constructor(private readonly commandBus: CommandBus) {}

  @Delete()
  @HttpCode(204)
  @NoPolicy('switches off the caller’s own lock')
  @Version('1')
  @ApiOperation({
    summary: 'Take the keys back from the guardians',
    description: 'Needs an open change window.',
  })
  @ApiResponse({ status: 204, description: 'The rules are the caller’s to change again' })
  @ApiProblemResponse({ status: 423, description: 'The rules are locked', code: 'LOCK_001' })
  async turnOffLock(@CurrentUser('id') ownerId: string): Promise<void> {
    await this.commandBus.execute(new TurnOffLockCommand({ ownerId }));
  }
}
