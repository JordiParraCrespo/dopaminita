import { ApiProblemResponse } from '@dopaminita/backend-core';
import { Controller, Get, Header, Param, ParseUUIDPipe, Query, Version } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { WebAppManifestDto } from '../../dtos/manifest.response.dto';
import { GetManifestQuery } from './get-manifest.query';
import { GetManifestRequest } from './get-manifest.request.dto';

@ApiTags('Guardian pages')
@ApiParam({ name: 'guardianId', format: 'uuid' })
@Controller('guardian/:guardianId')
export class GetManifestHttpController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get('manifest.webmanifest')
  @Header('Content-Type', 'application/manifest+json')
  @Header('Cache-Control', 'private, no-store')
  @NoPolicy('the signed code says which guardian the app is for')
  @Version('1')
  @ApiOperation({ summary: 'The manifest that puts a guardian’s page on their Home Screen' })
  @ApiResponse({ status: 200, type: WebAppManifestDto })
  @ApiProblemResponse({ status: 401, description: 'Not a good code', code: 'GUARDIAN_006' })
  getManifest(
    @Param('guardianId', ParseUUIDPipe) guardianId: string,
    @Query() { from }: GetManifestRequest,
  ): Promise<WebAppManifestDto> {
    return this.queryBus.execute(new GetManifestQuery(guardianId, from));
  }
}
