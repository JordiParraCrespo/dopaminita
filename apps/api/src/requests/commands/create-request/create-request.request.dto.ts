import { createRequestSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export class CreateRequestRequest extends createZodDto(createRequestSchema) {}
