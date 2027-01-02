import { ApiAuthProblemResponses, ApiProblemResponse } from '@dopaminita/backend-core';
import { Body, Controller, Post, UseGuards, Version } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CommandBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { CurrentUser } from '../../../auth/decorators/current-user.decorator';
import { ApiAuthGuard } from '../../../auth/guards/api-auth.guard';
import { createSecret } from '../../../locks/domain/secret.factory';
import { GuardianEntity } from '../../domain/guardian.entity';
import { inviteUrl } from '../../domain/guardian-link.factory';
import { InviteLinkResponseDto } from '../../dtos/invite.response.dto';
import { InviteGuardianCommand } from './invite-guardian.command';
import { InviteGuardianRequest } from './invite-guardian.request.dto';

@ApiTags('Guardians')
@ApiBearerAuth()
@ApiAuthProblemResponses()
@UseGuards(ApiAuthGuard)
@Controller('guardians')
export class InviteGuardianHttpController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly config: ConfigService,
  ) {}

  @Post()
  @NoPolicy('asks someone to guard the caller')
  @Version('1')
  @ApiOperation({
    summary: 'Ask someone to be a guardian',
    description: 'Needs an open change window while the guardians hold the keys.',
  })
  @ApiResponse({ status: 201, type: InviteLinkResponseDto })
  @ApiProblemResponse({ status: 409, description: 'No room for more', code: 'GUARDIAN_002' })
  @ApiProblemResponse({ status: 423, description: 'The rules are locked', code: 'LOCK_001' })
  async inviteGuardian(
    @CurrentUser('id') ownerId: string,
    @Body() body: InviteGuardianRequest,
  ): Promise<InviteLinkResponseDto> {
    const now = new Date();
    const { token, hash } = createSecret();
    const id = await this.commandBus.execute<InviteGuardianCommand, string>(
      new InviteGuardianCommand({ ownerId, ...body, inviteHash: hash, now }),
    );
    return {
      id,
      url: inviteUrl(this.config.getOrThrow('app.frontendUrl'), token),
      expiresAt: GuardianEntity.inviteEnd(now),
    };
  }
}
