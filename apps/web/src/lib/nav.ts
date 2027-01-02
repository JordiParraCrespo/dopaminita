import {
  LayoutGrid,
  MessageCircle,
  MonitorSmartphone,
  Settings,
  UsersRound,
} from '@dopaminita/design-system-web/icons';
import type { NavItem } from '@dopaminita/frontend-web';

/** The owner's screens, in the order the shell lists them. */
export const NAV = [
  { to: '/home', icon: MessageCircle, labelKey: 'lock.nav.chat' },
  { to: '/apps', icon: LayoutGrid, labelKey: 'lock.nav.apps' },
  { to: '/guardians', icon: UsersRound, labelKey: 'lock.nav.guardians' },
  { to: '/devices', icon: MonitorSmartphone, labelKey: 'lock.nav.devices' },
  { to: '/settings', icon: Settings, labelKey: 'lock.nav.settings' },
] as const satisfies readonly (Omit<NavItem, 'label'> & { labelKey: string })[];
