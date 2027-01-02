import type { ErrorDefinition } from '@dopaminita/backend-ddd';

export const GuardianErrors = {
  NOT_FOUND: {
    code: 'GUARDIAN_001',
    message: 'No guardian under that id',
    httpStatus: 404,
  },
  TOO_MANY: {
    code: 'GUARDIAN_002',
    message: 'There is no room for more guardians',
    httpStatus: 409,
  },
  INVITE_INVALID: {
    code: 'GUARDIAN_003',
    message: 'This link was already used or never existed',
    httpStatus: 404,
  },
  INVITE_EXPIRED: {
    code: 'GUARDIAN_004',
    message: 'This link has expired',
    httpStatus: 410,
  },
  OWN_GUARDIAN: {
    code: 'GUARDIAN_005',
    message: 'Nobody can be their own guardian',
    httpStatus: 403,
  },
  /** The browser holds no seat for this guardian, or held one that was taken away. */
  SIGNED_OUT: {
    code: 'GUARDIAN_006',
    message: 'This browser is not set up as that guardian',
    httpStatus: 401,
  },
} as const satisfies Record<string, ErrorDefinition>;
