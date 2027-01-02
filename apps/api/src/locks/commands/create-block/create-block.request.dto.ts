import { createBlockSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export class CreateBlockRequest extends createZodDto(createBlockSchema) {}
