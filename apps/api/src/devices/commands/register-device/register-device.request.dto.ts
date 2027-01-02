import { registerDeviceSchema } from '@dopaminita/shared';
import { createZodDto } from 'nestjs-zod';

export class RegisterDeviceRequest extends createZodDto(registerDeviceSchema) {}
