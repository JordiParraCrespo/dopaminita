import type { ErrorDefinition } from '@dopaminita/frontend-core';

export const ProfileErrors = {
  FETCH_FAILED: {
    code: 'PROFILE_CLIENT_001',
    message: 'Failed to fetch profile',
  },
  UPDATE_FAILED: {
    code: 'PROFILE_CLIENT_002',
    message: 'Failed to update profile',
  },
  // PROFILE_CLIENT_003 and _004 belong to the kernel's user-settings module.
  CHANGE_PASSWORD_FAILED: {
    code: 'PROFILE_CLIENT_007',
    message: 'Failed to change password',
  },
  FETCH_SESSIONS_FAILED: {
    code: 'PROFILE_CLIENT_008',
    message: 'Failed to fetch sessions',
  },
  REVOKE_SESSION_FAILED: {
    code: 'PROFILE_CLIENT_009',
    message: 'Failed to sign out that session',
  },
  DELETE_ACCOUNT_FAILED: {
    code: 'PROFILE_CLIENT_012',
    message: 'Failed to delete the account',
  },
} as const satisfies Record<string, ErrorDefinition>;
