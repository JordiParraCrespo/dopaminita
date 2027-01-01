import { updateRolePermissionsSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export class UpdateRolePermissionsRequest extends createZodDto(updateRolePermissionsSchema) {}
