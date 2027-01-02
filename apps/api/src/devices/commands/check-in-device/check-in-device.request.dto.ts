import { checkInDeviceSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export class CheckInDeviceRequest extends createZodDto(checkInDeviceSchema) {}
