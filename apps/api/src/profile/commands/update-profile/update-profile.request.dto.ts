import { updateProfileSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export class UpdateProfileRequest extends createZodDto(updateProfileSchema) {}
