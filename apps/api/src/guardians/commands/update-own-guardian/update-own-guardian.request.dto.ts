import { updateGuardianSelfSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export class UpdateOwnGuardianRequest extends createZodDto(updateGuardianSelfSchema) {}
