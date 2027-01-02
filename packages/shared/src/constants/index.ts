export * from './lock';

export const PAGINATION = {
  DEFAULT_PAGE: 1,
  /**
   * The last page an offset list takes; past it a `page` is a 400. A million
   * pages of the largest limit is 100 million rows, past any list paged by
   * offset.
   */
  MAX_PAGE: 1_000_000,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
} as const;

export const ROLES = {
  /** Platform super administrator: full access + Better Auth admin plugin powers. */
  SUPERADMIN: 'superadmin',
  ADMIN: 'admin',
  USER: 'user',
  /**
   * Tenant administrator. Only ever assigned **scoped to an organization**
   * (`user_role.organizationId`), to whoever creates a workspace or is invited
   * into one as owner/admin. Its grants stop at that organization's edge — it
   * is deliberately not `manage all`, so running a workspace never reaches the
   * platform's user directory or another tenant.
   */
  OWNER: 'owner',
} as const;

export const QUEUE_NAMES = {
  EMAIL: 'email',
  DEVICES: 'devices',
  NOTES: 'notes',
} as const;
