import type { LucideIcon } from '@dopaminita/design-system-web/icons';
import type { LinkProps } from '@tanstack/react-router';

/**
 * A route the shell may link to. In an app's program this is that app's own
 * route union, so its navigation cannot name a route it does not have; in the
 * kit's, where no router is registered, it is a string.
 */
export type NavTo = NonNullable<LinkProps['to']>;

export interface NavItem {
  to: NavTo;
  icon: LucideIcon;
  /** Already translated. */
  label: string;
  /** Something there waits for the reader. */
  hasNews?: boolean;
}
