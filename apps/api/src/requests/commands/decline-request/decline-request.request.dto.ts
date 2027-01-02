import { declineRequestSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export class DeclineRequestRequest extends createZodDto(declineRequestSchema) {}
