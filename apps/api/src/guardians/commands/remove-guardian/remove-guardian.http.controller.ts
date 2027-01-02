import { ApiAuthProblemResponses, ApiProblemResponse } from '@dopaminita/backend-core';
import {
  Controller,
  Delete,
  HttpCode,
  Param,
  ParseUUIDPipe,
  UseGuards,
  Version,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { CurrentUser } from '../../../auth/decorators/current-user.decorator';
import { ApiAuthGuard } from '../../../auth/guards/api-auth.guard';
import { RemoveGuardianCommand } from './remove-guardian.command';

@ApiTags('Guardians')
@ApiBearerAuth()
@ApiAuthProblemResponses()
@UseGuards(ApiAuthGuard)
@Controller('guardians')
export class RemoveGuardianHttpController {
  constructor(private readonly commandBus: CommandBus) {}

  @Delete(':id')
  @HttpCode(204)
  @NoPolicy('removes one of the caller’s own guardians')
  @Version('1')
  @ApiOperation({
    summary: 'Take a guardian’s key away',
    description:
      'Needs an open change window while the guardians hold the keys, unless they never accepted.',
  })
  @ApiResponse({ status: 204, description: 'No longer a guardian' })
  @ApiProblemResponse({ status: 404, description: 'No such guardian', code: 'GUARDIAN_001' })
  @ApiProblemResponse({ status: 423, description: 'The rules are locked', code: 'LOCK_001' })
  async removeGuardian(
    @CurrentUser('id') ownerId: string,
    @Param('id', ParseUUIDPipe) guardianId: string,
  ): Promise<void> {
    await this.commandBus.execute(new RemoveGuardianCommand({ ownerId, guardianId }));
  }
}
