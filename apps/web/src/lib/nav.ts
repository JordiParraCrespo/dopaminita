import { LayoutDashboard, Settings, UserRound } from '@dopaminita/design-system-web/icons';
import type { NavItem, NavLink } from '@dopaminita/frontend-web';

/**
 * The workspace's destinations, in the order the sidebar lists them: Dashboard
 * first, then the working surfaces, with Settings held back at the bottom. One
 * model, read by both the sidebar and the command palette, so a page can never
 * appear in one and not the other.
 *
 * Both rows are ungated: the dashboard reads only the caller's own profile,
 * and every user's Settings are their own. A row that does
 * need a permission takes its `policies` from `ENDPOINT_POLICIES` in
 * `@dopaminita/shared/permissions`, keyed by the endpoint its screen reads
 * (`ENDPOINT_POLICIES['/roles']`), never a rule list written out here — the
 * API's `endpoint-policies.spec.ts` holds the controller to that same entry.
 */
export const NAV = [
  { to: '/dashboard', icon: LayoutDashboard, labelKey: 'dashboard', policies: [] },
  { to: '/settings', icon: Settings, labelKey: 'settings', policies: [] },
] as const satisfies readonly NavItem[];

/** The account menu's own destinations, above the language list. */
export const USER_MENU_LINKS = [
  { to: '/profile', icon: UserRound, labelKey: 'viewProfile' },
  { to: '/settings', icon: Settings, labelKey: 'settings' },
] as const satisfies readonly NavLink[];
