import { updateUserSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export class UpdateUserRequest extends createZodDto(updateUserSchema) {}
