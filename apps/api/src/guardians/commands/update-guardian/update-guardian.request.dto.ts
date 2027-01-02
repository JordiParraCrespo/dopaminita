import { updateGuardianSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export class UpdateGuardianRequest extends createZodDto(updateGuardianSchema) {}
