import type { ErrorDefinition } from '@dopaminita/backend-ddd';

export const LockErrors = {
  /** The change would loosen a lock whose keys are with the guardians. */
  LOCKED: {
    code: 'LOCK_001',
    message: 'The rules are locked. Ask a guardian before you change them',
    httpStatus: 423,
  },
  BLOCK_NOT_FOUND: {
    code: 'LOCK_002',
    message: 'Nothing is blocked under that id',
    httpStatus: 404,
  },
  BLOCK_EXISTS: {
    code: 'LOCK_003',
    message: 'That is already blocked',
    httpStatus: 409,
  },
  TOO_MANY_BLOCKS: {
    code: 'LOCK_004',
    message: 'There is no room for more',
    httpStatus: 409,
  },
  NOT_READY: {
    code: 'LOCK_005',
    message: 'Block something and have a guardian accept before you hand over the keys',
    httpStatus: 409,
  },
} as const satisfies Record<string, ErrorDefinition>;
