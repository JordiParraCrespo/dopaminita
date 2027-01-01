import { createRoleSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export class CreateRoleRequest extends createZodDto(createRoleSchema) {}
