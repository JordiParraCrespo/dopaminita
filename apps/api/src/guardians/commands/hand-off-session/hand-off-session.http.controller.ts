import { ApiProblemResponse } from '@dopaminita/backend-core';
import {
  Body,
  Controller,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  Res,
  Version,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CommandBus } from '@nestjs/cqrs';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { createSecret } from '../../../locks/domain/secret.factory';
import {
  browserLabel,
  servesHttps,
  setGuardianCookie,
} from '../../infrastructure/guardian-cookie.util';
import { HandOffSessionCommand } from './hand-off-session.command';
import { HandOffSessionRequest } from './hand-off-session.request.dto';

@ApiTags('Guardian pages')
@Controller('guardian/:guardianId')
export class HandOffSessionHttpController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly config: ConfigService,
  ) {}

  @Post('hand-off')
  @HttpCode(204)
  @NoPolicy('the signed code says which guardian the app is for')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Version('1')
  @ApiOperation({ summary: 'Set up the guardian’s Home Screen app with the code it opened with' })
  @ApiResponse({ status: 204, description: 'This app is set up as the guardian' })
  @ApiProblemResponse({ status: 401, description: 'Not a good code', code: 'GUARDIAN_006' })
  @ApiProblemResponse({ status: 404, description: 'No such guardian', code: 'GUARDIAN_001' })
  async handOffSession(
    @Param('guardianId', ParseUUIDPipe) guardianId: string,
    @Body() { code }: HandOffSessionRequest,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const cookie = createSecret();
    const label = browserLabel(request.headers['user-agent']);
    await this.commandBus.execute(
      new HandOffSessionCommand({ guardianId, code, seat: { tokenHash: cookie.hash, label } }),
    );
    const secure = servesHttps(this.config);
    setGuardianCookie(response, { guardianId, token: cookie.token, secure });
  }
}
