import type { ErrorDefinition } from '@dopaminita/backend-ddd';

export const RequestErrors = {
  NOT_FOUND: {
    code: 'REQUEST_001',
    message: 'No request under that id',
    httpStatus: 404,
  },
  ALREADY_WAITING: {
    code: 'REQUEST_002',
    message: 'Another request is still waiting for an answer',
    httpStatus: 409,
  },
  NOT_WAITING: {
    code: 'REQUEST_003',
    message: 'This request is no longer waiting for an answer',
    httpStatus: 409,
  },
  WRONG_PIN: {
    code: 'REQUEST_004',
    message: 'That is not the PIN',
    httpStatus: 403,
  },
  NO_PIN: {
    code: 'REQUEST_005',
    message: 'No PIN is good for this request right now',
    httpStatus: 409,
  },
  NEEDS_PIN: {
    code: 'REQUEST_006',
    message: 'Only a PIN opens this for now',
    httpStatus: 403,
  },
  NUDGED_ALREADY: {
    code: 'REQUEST_007',
    message: 'The guardians were reminded a moment ago',
    httpStatus: 429,
  },
  NOTHING_TO_ASK: {
    code: 'REQUEST_008',
    message: 'Nobody holds the keys yet, so nothing is locked',
    httpStatus: 409,
  },
  UNKNOWN_BLOCK: {
    code: 'REQUEST_009',
    message: 'Something in this request is not blocked',
    httpStatus: 404,
  },
} as const satisfies Record<string, ErrorDefinition>;
