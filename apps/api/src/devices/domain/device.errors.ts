import type { ErrorDefinition } from '@dopaminita/backend-ddd';

export const DeviceErrors = {
  NOT_FOUND: {
    code: 'DEVICE_001',
    message: 'No device under that id',
    httpStatus: 404,
  },
} as const satisfies Record<string, ErrorDefinition>;
