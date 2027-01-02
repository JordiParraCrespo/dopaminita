import { ApiProblemResponse } from '@dopaminita/backend-core';
import { Body, Controller, HttpCode, Post, Req, Res, UseGuards, Version } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CommandBus } from '@nestjs/cqrs';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { CurrentUser } from '../../../auth/decorators/current-user.decorator';
import { OptionalApiAuthGuard } from '../../../auth/guards/optional-api-auth.guard';
import { createSecret } from '../../../locks/domain/secret.factory';
import { AcceptedInviteResponseDto } from '../../dtos/invite.response.dto';
import {
  browserLabel,
  servesHttps,
  setGuardianCookie,
} from '../../infrastructure/guardian-cookie.util';
import { AcceptInviteCommand } from './accept-invite.command';
import { AcceptInviteRequest } from './accept-invite.request.dto';

@ApiTags('Guardian pages')
@UseGuards(OptionalApiAuthGuard)
@Controller('invites')
export class AcceptInviteHttpController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly config: ConfigService,
  ) {}

  @Post('accept')
  @HttpCode(200)
  @NoPolicy('whoever holds the link is who it was sent to')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Version('1')
  @ApiOperation({
    summary: 'Become a guardian',
    description: 'Uses the link up and sets up this browser as the guardian, with a cookie.',
  })
  @ApiResponse({ status: 200, type: AcceptedInviteResponseDto })
  @ApiProblemResponse({ status: 403, description: 'It is your own lock', code: 'GUARDIAN_005' })
  @ApiProblemResponse({ status: 404, description: 'Used or unknown', code: 'GUARDIAN_003' })
  @ApiProblemResponse({ status: 410, description: 'Expired', code: 'GUARDIAN_004' })
  async acceptInvite(
    @CurrentUser('id') userId: string | undefined,
    @Body() { token, locale }: AcceptInviteRequest,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AcceptedInviteResponseDto> {
    const cookie = createSecret();
    const guardianId = await this.commandBus.execute<AcceptInviteCommand, string>(
      new AcceptInviteCommand({
        token,
        locale,
        userId: userId ?? null,
        seat: { tokenHash: cookie.hash, label: browserLabel(request.headers['user-agent']) },
      }),
    );
    const secure = servesHttps(this.config);
    setGuardianCookie(response, { guardianId, token: cookie.token, secure });
    return { guardianId };
  }
}
