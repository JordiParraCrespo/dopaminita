import { ApiProblemResponse } from '@dopaminita/backend-core';
import { Body, Controller, HttpCode, Post, Version } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { InvitePreviewResponseDto } from '../../dtos/invite.response.dto';
import { PreviewInviteQuery } from './preview-invite.query';
import { PreviewInviteRequest } from './preview-invite.request.dto';

@ApiTags('Guardian pages')
@Controller('invites')
export class PreviewInviteHttpController {
  constructor(private readonly queryBus: QueryBus) {}

  // A read with a body: in the path, the token would be in every access log.
  @Post('preview')
  @HttpCode(200)
  @NoPolicy('whoever holds the link is who it was sent to')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Version('1')
  @ApiOperation({ summary: 'See who an invitation is from, without using it' })
  @ApiResponse({ status: 200, type: InvitePreviewResponseDto })
  @ApiProblemResponse({ status: 404, description: 'Used or unknown', code: 'GUARDIAN_003' })
  @ApiProblemResponse({ status: 410, description: 'Expired', code: 'GUARDIAN_004' })
  previewInvite(@Body() { token }: PreviewInviteRequest): Promise<InvitePreviewResponseDto> {
    return this.queryBus.execute(new PreviewInviteQuery(token));
  }
}
