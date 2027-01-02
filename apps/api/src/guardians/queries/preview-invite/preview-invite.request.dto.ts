import { previewInviteSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export class PreviewInviteRequest extends createZodDto(previewInviteSchema) {}
