import { emailNewLinkSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export class EmailNewLinkRequest extends createZodDto(emailNewLinkSchema) {}
