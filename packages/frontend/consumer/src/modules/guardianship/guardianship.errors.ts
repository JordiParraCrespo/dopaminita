import type { ErrorDefinition } from '@dopaminita/frontend-core';

export const GuardianshipErrors = {
  INVITE_FAILED: { code: 'GUARDIANSHIP_CLIENT_001', message: 'Failed to read the invitation' },
  FETCH_FAILED: { code: 'GUARDIANSHIP_CLIENT_002', message: 'Failed to fetch the page' },
  ANSWER_FAILED: { code: 'GUARDIANSHIP_CLIENT_003', message: 'Failed to send the answer' },
  CHANGE_FAILED: { code: 'GUARDIANSHIP_CLIENT_004', message: 'Failed to save the change' },
} as const satisfies Record<string, ErrorDefinition>;
