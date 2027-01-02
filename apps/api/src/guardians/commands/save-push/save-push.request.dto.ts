import { pushSubscriptionSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export class SavePushRequest extends createZodDto(pushSubscriptionSchema) {}
