import { goodbyeSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export class SayGoodbyeRequest extends createZodDto(goodbyeSchema) {}
