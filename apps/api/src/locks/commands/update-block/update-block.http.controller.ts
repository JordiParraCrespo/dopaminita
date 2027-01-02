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
import { UpdateBlockCommand } from './update-block.command';
import { UpdateBlockRequest } from './update-block.request.dto';

@ApiTags('Lock')
@ApiBearerAuth()
@ApiAuthProblemResponses()
@UseGuards(ApiAuthGuard)
@Controller('blocks')
export class UpdateBlockHttpController {
  constructor(private readonly commandBus: CommandBus) {}

  @Patch(':id')
  @HttpCode(204)
  @NoPolicy('edits the caller’s own list')
  @Version('1')
  @ApiOperation({
    summary: 'Rename a block or change its sites',
    description: 'Taking a site out needs an open change window while the guardians hold the keys.',
  })
  @ApiResponse({ status: 204, description: 'Changed' })
  @ApiProblemResponse({ status: 404, description: 'No such block', code: 'LOCK_002' })
  @ApiProblemResponse({ status: 423, description: 'The rules are locked', code: 'LOCK_001' })
  async updateBlock(
    @CurrentUser('id') ownerId: string,
    @Param('id', ParseUUIDPipe) blockId: string,
    @Body() body: UpdateBlockRequest,
  ): Promise<void> {
    await this.commandBus.execute(new UpdateBlockCommand({ ownerId, blockId, ...body }));
  }
}
