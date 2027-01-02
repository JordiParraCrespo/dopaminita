import { inviteGuardianSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export class InviteGuardianRequest extends createZodDto(inviteGuardianSchema) {}
