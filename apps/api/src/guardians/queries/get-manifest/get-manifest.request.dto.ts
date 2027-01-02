import { handOffSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

/** `from`, as in the address the app starts with. */
export const getManifestSchema = z.object({ from: handOffSchema.shape.code });

export class GetManifestRequest extends createZodDto(getManifestSchema) {}
