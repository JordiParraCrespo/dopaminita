import { deleteAccountSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export class DeleteAccountRequest extends createZodDto(deleteAccountSchema) {}
