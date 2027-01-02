import { ApiProblemResponse } from '@dopaminita/backend-core';
import { Body, Controller, HttpCode, Patch, UseGuards, Version } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { Seated } from '../../decorators/seated-guardian.decorator';
import { GuardianGuard, type SeatedGuardian } from '../../guards/guardian.guard';
import { UpdateOwnGuardianCommand } from './update-own-guardian.command';
import { UpdateOwnGuardianRequest } from './update-own-guardian.request.dto';

@ApiTags('Guardian pages')
@ApiParam({ name: 'guardianId', format: 'uuid' })
@UseGuards(GuardianGuard)
@Controller('guardian/:guardianId')
export class UpdateOwnGuardianHttpController {
  constructor(private readonly commandBus: CommandBus) {}

  @Patch()
  @HttpCode(204)
  @NoPolicy('the guardian’s own language and address')
  @Version('1')
  @ApiOperation({ summary: 'Change a guardian’s own language or email address' })
  @ApiResponse({ status: 204, description: 'Changed' })
  @ApiProblemResponse({ status: 401, description: 'Not set up here', code: 'GUARDIAN_006' })
  @ApiProblemResponse({ status: 404, description: 'No such guardian', code: 'GUARDIAN_001' })
  async updateOwnGuardian(
    @Seated() { guardian }: SeatedGuardian,
    @Body() body: UpdateOwnGuardianRequest,
  ): Promise<void> {
    await this.commandBus.execute(
      new UpdateOwnGuardianCommand({ guardianId: guardian.id, ...body }),
    );
  }
}
