import { ApiAuthProblemResponses, ApiProblemResponse } from '@dopaminita/backend-core';
import {
  Body,
  Controller,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  UseGuards,
  Version,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { CurrentUser } from '../../../auth/decorators/current-user.decorator';
import { ApiAuthGuard } from '../../../auth/guards/api-auth.guard';
import { UpdateGuardianCommand } from './update-guardian.command';
import { UpdateGuardianRequest } from './update-guardian.request.dto';

@ApiTags('Guardians')
@ApiBearerAuth()
@ApiAuthProblemResponses()
@UseGuards(ApiAuthGuard)
@Controller('guardians')
export class UpdateGuardianHttpController {
  constructor(private readonly commandBus: CommandBus) {}

  @Patch(':id')
  @HttpCode(204)
  @NoPolicy('renames one of the caller’s own guardians')
  @Version('1')
  @ApiOperation({ summary: 'Change a guardian’s name or character' })
  @ApiResponse({ status: 204, description: 'Changed' })
  @ApiProblemResponse({ status: 404, description: 'No such guardian', code: 'GUARDIAN_001' })
  async updateGuardian(
    @CurrentUser('id') ownerId: string,
    @Param('id', ParseUUIDPipe) guardianId: string,
    @Body() body: UpdateGuardianRequest,
  ): Promise<void> {
    await this.commandBus.execute(new UpdateGuardianCommand({ ownerId, guardianId, ...body }));
  }
}
