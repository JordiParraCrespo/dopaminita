import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const listActivitySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(30),
  before: z.uuid().optional(),
});

export class ListActivityRequest extends createZodDto(listActivitySchema) {}
