import { acceptInviteSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export class AcceptInviteRequest extends createZodDto(acceptInviteSchema) {}
