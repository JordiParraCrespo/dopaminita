import { ApiAuthProblemResponses, ApiProblemResponse } from '@dopaminita/backend-core';
import {
  Controller,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
  Version,
} from '@nestjs/common';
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
import { RenewInviteCommand } from './renew-invite.command';

@ApiTags('Guardians')
@ApiBearerAuth()
@ApiAuthProblemResponses()
@UseGuards(ApiAuthGuard)
@Controller('guardians')
export class RenewInviteHttpController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly config: ConfigService,
  ) {}

  @Post(':id/invite')
  @HttpCode(200)
  @NoPolicy('makes a new link for one of the caller’s own guardians')
  @Version('1')
  @ApiOperation({
    summary: 'Make a new link for a guardian',
    description:
      'The link sent before stops working. Needs an open change window while the guardians hold the keys.',
  })
  @ApiResponse({ status: 200, type: InviteLinkResponseDto })
  @ApiProblemResponse({ status: 404, description: 'No such guardian', code: 'GUARDIAN_001' })
  @ApiProblemResponse({ status: 423, description: 'The rules are locked', code: 'LOCK_001' })
  async renewInvite(
    @CurrentUser('id') ownerId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<InviteLinkResponseDto> {
    const now = new Date();
    const { token, hash } = createSecret();
    await this.commandBus.execute(
      new RenewInviteCommand({ ownerId, guardianId: id, inviteHash: hash, now }),
    );
    return {
      id,
      url: inviteUrl(this.config.getOrThrow('app.frontendUrl'), token),
      expiresAt: GuardianEntity.inviteEnd(now),
    };
  }
}
