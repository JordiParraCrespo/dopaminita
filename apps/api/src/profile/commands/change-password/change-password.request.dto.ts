import { changeOwnPasswordSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export class ChangePasswordRequest extends createZodDto(changeOwnPasswordSchema) {}
