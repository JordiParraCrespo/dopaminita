import { updateUserSettingsSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export class UpdateUserSettingsRequest extends createZodDto(updateUserSettingsSchema) {}
