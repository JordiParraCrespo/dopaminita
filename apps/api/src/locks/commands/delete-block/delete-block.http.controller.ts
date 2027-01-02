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
import { DeleteBlockCommand } from './delete-block.command';

@ApiTags('Lock')
@ApiBearerAuth()
@ApiAuthProblemResponses()
@UseGuards(ApiAuthGuard)
@Controller('blocks')
export class DeleteBlockHttpController {
  constructor(private readonly commandBus: CommandBus) {}

  @Delete(':id')
  @HttpCode(204)
  @NoPolicy('takes from the caller’s own list')
  @Version('1')
  @ApiOperation({
    summary: 'Stop blocking something',
    description: 'Needs an open change window while the guardians hold the keys.',
  })
  @ApiResponse({ status: 204, description: 'No longer blocked' })
  @ApiProblemResponse({ status: 404, description: 'No such block', code: 'LOCK_002' })
  @ApiProblemResponse({ status: 423, description: 'The rules are locked', code: 'LOCK_001' })
  async deleteBlock(
    @CurrentUser('id') ownerId: string,
    @Param('id', ParseUUIDPipe) blockId: string,
  ): Promise<void> {
    await this.commandBus.execute(new DeleteBlockCommand({ ownerId, blockId }));
  }
}
