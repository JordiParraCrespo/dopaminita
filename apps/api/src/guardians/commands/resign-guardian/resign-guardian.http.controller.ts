import { ApiProblemResponse } from '@dopaminita/backend-core';
import { Controller, Delete, HttpCode, Res, UseGuards, Version } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CommandBus } from '@nestjs/cqrs';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { Seated } from '../../decorators/seated-guardian.decorator';
import { GuardianGuard, type SeatedGuardian } from '../../guards/guardian.guard';
import { clearGuardianCookie, servesHttps } from '../../infrastructure/guardian-cookie.util';
import { ResignGuardianCommand } from './resign-guardian.command';

@ApiTags('Guardian pages')
@ApiParam({ name: 'guardianId', format: 'uuid' })
@UseGuards(GuardianGuard)
@Controller('guardian/:guardianId')
export class ResignGuardianHttpController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly config: ConfigService,
  ) {}

  @Delete()
  @HttpCode(204)
  @NoPolicy('a guardian may stop whenever they want')
  @Version('1')
  @ApiOperation({ summary: 'Stop being a guardian' })
  @ApiResponse({ status: 204, description: 'No longer a guardian' })
  @ApiProblemResponse({ status: 401, description: 'Not set up here', code: 'GUARDIAN_006' })
  @ApiProblemResponse({ status: 404, description: 'No such guardian', code: 'GUARDIAN_001' })
  async resignGuardian(
    @Seated() { guardian }: SeatedGuardian,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const guardianId = guardian.id;
    await this.commandBus.execute(new ResignGuardianCommand({ guardianId }));
    clearGuardianCookie(response, { guardianId, secure: servesHttps(this.config) });
  }
}
