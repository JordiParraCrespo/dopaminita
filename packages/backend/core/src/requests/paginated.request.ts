import { paginationSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export { paginationSchema };

export class PaginatedRequest extends createZodDto(paginationSchema) {}
