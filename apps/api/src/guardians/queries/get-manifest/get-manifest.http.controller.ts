import { ApiProblemResponse } from '@dopaminita/backend-core';
import { Controller, Get, Header, UseGuards, Version } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { Seated } from '../../decorators/seated-guardian.decorator';
import { WebAppManifestDto } from '../../dtos/manifest.response.dto';
import { GuardianGuard, type SeatedGuardian } from '../../guards/guardian.guard';
import { GetManifestQuery } from './get-manifest.query';

@ApiTags('Guardian pages')
@ApiParam({ name: 'guardianId', format: 'uuid' })
@UseGuards(GuardianGuard)
@Controller('guardian/:guardianId')
export class GetManifestHttpController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get('manifest.webmanifest')
  @Header('Content-Type', 'application/manifest+json')
  @Header('Cache-Control', 'private, no-store')
  @NoPolicy('the guardian’s own page')
  @Version('1')
  @ApiOperation({ summary: 'The manifest that puts a guardian’s page on their Home Screen' })
  @ApiResponse({ status: 200, type: WebAppManifestDto })
  @ApiProblemResponse({ status: 401, description: 'Not set up here', code: 'GUARDIAN_006' })
  getManifest(@Seated() { guardian }: SeatedGuardian): Promise<WebAppManifestDto> {
    return this.queryBus.execute(new GetManifestQuery(guardian));
  }
}
