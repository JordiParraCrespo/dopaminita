import { updateRoleSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export class UpdateRoleRequest extends createZodDto(updateRoleSchema) {}
