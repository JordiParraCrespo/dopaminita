import { handOffSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export class HandOffSessionRequest extends createZodDto(handOffSchema) {}
