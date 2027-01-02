import { Card } from '@dopaminita/design-system-web';
import { SignInScreen } from '@/features/auth/screens/sign-in';
import { SessionGate } from '@/features/auth/sections/session-gate';
import { Doorways } from '@/features/locks/sections/doorways';
import { LockBadge } from '@/features/locks/sections/lock-badge';
import { AccountCard } from '@/features/profile/sections/account-card';
import { Appearance } from '@/features/user-settings/sections/appearance';
import { Privacy } from '@/features/user-settings/sections/privacy';
import { Shortcuts } from '@/features/user-settings/sections/shortcuts';
import { mount } from '@/providers/mount';

/**
 * The options page, in a tab of its own. Also what a first install opens
 * (`background/index.ts`): the place to sign in, and to read what the
 * extension can and cannot see before it is ever used.
 */
function Options() {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 px-6 py-12">
      <LockBadge />

      <SessionGate
        signedOut={
          <Card size="lg">
            <SignInScreen />
          </Card>
        }
      >
        <AccountCard />
      </SessionGate>

      <Doorways />
      <Appearance />
      <Shortcuts />
      <Privacy />
    </main>
  );
}

mount(<Options />);
