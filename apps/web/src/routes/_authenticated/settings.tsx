import {
  KeyRound,
  Lock,
  MonitorSmartphone,
  Palette,
  UserRound,
} from '@dopaminita/design-system-web/icons';
import { SectionNav } from '@dopaminita/frontend-web';
import { createFileRoute } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { LockRulesSection } from '@/features/locks/sections/lock-rules';
import { DetailsSection } from '@/features/profile/sections/details';
import { PasswordSection } from '@/features/profile/sections/password';
import { PreferencesSection } from '@/features/profile/sections/preferences';
import { SessionsSection } from '@/features/profile/sections/sessions';
import { SignOutButton } from '@/features/profile/sections/sign-out-button';

const SECTIONS = [
  { key: 'lock', icon: Lock },
  { key: 'profile', icon: UserRound },
  { key: 'password', icon: KeyRound },
  { key: 'sessions', icon: MonitorSmartphone },
  { key: 'preferences', icon: Palette },
] as const;

type SectionKey = (typeof SECTIONS)[number]['key'];

/** The open section is in the address, so the back button steps out of it. */
export const Route = createFileRoute('/_authenticated/settings')({
  validateSearch: ({ section }: Record<string, unknown>): { section?: SectionKey } => ({
    section: SECTIONS.find(({ key }) => key === section)?.key,
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { t } = useTranslation();
  const { section } = Route.useSearch();
  const active = section ?? SECTIONS[0].key;

  return (
    <SectionNav
      title={t('settings.title')}
      items={SECTIONS.map(({ key, icon }) => ({ key, icon, label: t(`settings.sections.${key}`) }))}
      active={active}
      isChosen={section !== undefined}
      linkTo={(key) => ({ to: '/settings', search: { section: key } })}
      backTo={{ to: '/settings', search: {} }}
      foot={<SignOutButton />}
    >
      {active === 'lock' ? <LockRulesSection /> : null}
      {active === 'profile' ? <DetailsSection /> : null}
      {active === 'password' ? <PasswordSection /> : null}
      {active === 'sessions' ? <SessionsSection /> : null}
      {active === 'preferences' ? <PreferencesSection /> : null}
    </SectionNav>
  );
}
