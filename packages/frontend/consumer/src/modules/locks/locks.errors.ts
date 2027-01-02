import type { ErrorDefinition } from '@dopaminita/frontend-core';

export const LocksErrors = {
  FETCH_FAILED: { code: 'LOCKS_CLIENT_001', message: 'Failed to fetch the lock' },
  CHANGE_FAILED: { code: 'LOCKS_CLIENT_002', message: 'Failed to change the lock' },
  ACTIVITY_FAILED: { code: 'LOCKS_CLIENT_003', message: 'Failed to fetch the activity' },
  REQUEST_FAILED: { code: 'LOCKS_CLIENT_004', message: 'Failed to send the request' },
  DEVICE_FAILED: { code: 'LOCKS_CLIENT_005', message: 'Failed to update the device' },
} as const satisfies Record<string, ErrorDefinition>;
