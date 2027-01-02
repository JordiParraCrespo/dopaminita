import { ApiAuthProblemResponses, ApiProblemResponse } from '@dopaminita/backend-core';
import { Body, Controller, Post, UseGuards, Version } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { CurrentUser } from '../../../auth/decorators/current-user.decorator';
import { ApiAuthGuard } from '../../../auth/guards/api-auth.guard';
import { CreatedResponseDto } from '../../dtos/created.response.dto';
import { CreateBlockCommand } from './create-block.command';
import { CreateBlockRequest } from './create-block.request.dto';

@ApiTags('Lock')
@ApiBearerAuth()
@ApiAuthProblemResponses()
@UseGuards(ApiAuthGuard)
@Controller('blocks')
export class CreateBlockHttpController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post()
  @NoPolicy('adds to the caller’s own list')
  @Version('1')
  @ApiOperation({ summary: 'Block an app or a site' })
  @ApiResponse({ status: 201, type: CreatedResponseDto })
  @ApiProblemResponse({ status: 409, description: 'Already blocked', code: 'LOCK_003' })
  @ApiProblemResponse({ status: 409, description: 'The list is full', code: 'LOCK_004' })
  async createBlock(
    @CurrentUser('id') ownerId: string,
    @Body() body: CreateBlockRequest,
  ): Promise<CreatedResponseDto> {
    return { id: await this.commandBus.execute(new CreateBlockCommand({ ownerId, ...body })) };
  }
}
