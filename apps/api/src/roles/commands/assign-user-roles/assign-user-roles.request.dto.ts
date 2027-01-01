import { assignUserRolesSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export class AssignUserRolesRequest extends createZodDto(assignUserRolesSchema) {}
