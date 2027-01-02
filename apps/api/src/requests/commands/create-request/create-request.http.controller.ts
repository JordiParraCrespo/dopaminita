import { ApiAuthProblemResponses, ApiProblemResponse } from '@dopaminita/backend-core';
import { Body, Controller, Post, UseGuards, Version } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { CurrentUser } from '../../../auth/decorators/current-user.decorator';
import { ApiAuthGuard } from '../../../auth/guards/api-auth.guard';
import { CreatedResponseDto } from '../../../locks/dtos/created.response.dto';
import { CreateRequestCommand } from './create-request.command';
import { CreateRequestRequest } from './create-request.request.dto';

@ApiTags('Requests')
@ApiBearerAuth()
@ApiAuthProblemResponses()
@UseGuards(ApiAuthGuard)
@Controller('requests')
export class CreateRequestHttpController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post()
  @NoPolicy('asks the caller’s own guardians')
  @Version('1')
  @ApiOperation({
    summary: 'Ask the guardians for a PIN',
    description:
      'To open blocked things for a while, or to change the rules. One request waits at a time.',
  })
  @ApiResponse({ status: 201, type: CreatedResponseDto })
  @ApiProblemResponse({ status: 404, description: 'Something is not blocked', code: 'REQUEST_009' })
  @ApiProblemResponse({ status: 409, description: 'One is waiting already', code: 'REQUEST_002' })
  @ApiProblemResponse({ status: 409, description: 'Nothing is locked', code: 'REQUEST_008' })
  async createRequest(
    @CurrentUser('id') ownerId: string,
    @Body() body: CreateRequestRequest,
  ): Promise<CreatedResponseDto> {
    return { id: await this.commandBus.execute(new CreateRequestCommand({ ownerId, ...body })) };
  }
}
