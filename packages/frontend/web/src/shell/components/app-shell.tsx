import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useApplyUserSettings } from '../../i18n';
import type { NavItem } from '../lib/nav';
import { NavRail } from './nav-rail';
import { TabBar } from './tab-bar';

/**
 * The signed-in chrome: the screens at the side, or at the bottom of a phone,
 * and the one that is open beside them. An app's `_authenticated` route decides
 * who gets in and mounts this around its `Outlet`.
 */
export function AppShell({ nav, children }: { nav: readonly NavItem[]; children: ReactNode }) {
  const { t } = useTranslation();
  useApplyUserSettings();

  return (
    <div className="flex h-dvh bg-background">
      <NavRail label={t('nav.main')} items={nav} />
      <div className="relative flex min-w-0 flex-1 flex-col">{children}</div>
      <TabBar label={t('nav.main')} items={nav} />
    </div>
  );
}
