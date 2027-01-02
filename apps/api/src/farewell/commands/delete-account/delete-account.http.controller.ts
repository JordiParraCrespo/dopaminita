import { ApiAuthProblemResponses, ApiProblemResponse } from '@dopaminita/backend-core';
import { Body, Controller, Delete, HttpCode, Req, UseGuards, Version } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { CurrentUser } from '../../../auth/decorators/current-user.decorator';
import { ApiAuthGuard } from '../../../auth/guards/api-auth.guard';
import { DeleteAccountCommand } from './delete-account.command';
import { DeleteAccountRequest } from './delete-account.request.dto';

@ApiTags('Profile')
@ApiBearerAuth()
@ApiAuthProblemResponses()
@UseGuards(ApiAuthGuard)
@Controller('profile')
export class DeleteAccountHttpController {
  constructor(private readonly commandBus: CommandBus) {}

  // No `@RequireScopes`: a browser or app session only, never an API token.
  @Delete()
  @NoPolicy('deletes the caller’s own account')
  @Version('1')
  @HttpCode(204)
  // The password is guessed here as well as it is on `profile/password`.
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Delete the current user’s account',
    description:
      'Everything that belongs to it goes too, at once: the lock, its guardians, what happened. The guardians are told.',
  })
  @ApiResponse({ status: 204, description: 'Account deleted' })
  @ApiProblemResponse({
    status: 400,
    description: 'The account has a password, and this is not it',
    code: 'PROFILE_002',
  })
  @ApiProblemResponse({ status: 404, description: 'Profile not found', code: 'PROFILE_001' })
  @ApiProblemResponse({ status: 429, description: 'Rate limit reached', code: 'RATE_001' })
  async deleteAccount(
    @Req() request: Request,
    @CurrentUser('id') userId: string,
    @Body() { password }: DeleteAccountRequest,
  ): Promise<void> {
    await this.commandBus.execute(
      new DeleteAccountCommand({ headers: request.headers, userId, password }),
    );
  }
}
