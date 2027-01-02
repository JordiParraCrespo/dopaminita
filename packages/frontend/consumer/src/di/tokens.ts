import { TOKENS as KERNEL_TOKENS } from '@dopaminita/frontend-core';

/**
 * DI tokens of the consumer product, on top of the kernel's. A consumer
 * service injects `TOKENS.AnalyticsService` (kernel) and
 * `TOKENS.LocksRepository` (its own) through the one object.
 */
export const TOKENS = {
  ...KERNEL_TOKENS,
  GuardianshipRepository: Symbol.for('GuardianshipRepository'),
  GuardianshipService: Symbol.for('GuardianshipService'),
  LocksRepository: Symbol.for('LocksRepository'),
  LocksService: Symbol.for('LocksService'),
  ProfileRepository: Symbol.for('ProfileRepository'),
  ProfileService: Symbol.for('ProfileService'),
} as const;
