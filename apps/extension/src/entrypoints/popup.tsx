import { useAuthState } from '@dopaminita/frontend-core/react';
import { SignInScreen } from '@/features/auth/screens/sign-in';
import { SessionGate } from '@/features/auth/sections/session-gate';
import { PopupScreen } from '@/features/locks/screens/popup';
import { Doorways } from '@/features/locks/sections/doorways';
import { LockBadge } from '@/features/locks/sections/lock-badge';
import { AccountMenu } from '@/features/profile/sections/account-menu';
import { mount } from '@/providers/mount';

/** What the toolbar button opens: the lock at a glance, and asking for something. */
function Popup() {
  const { isAuthenticated } = useAuthState();

  return (
    <main className="relative flex flex-col gap-6 p-5">
      {isAuthenticated ? (
        <div className="absolute top-3 right-3">
          <AccountMenu />
        </div>
      ) : null}
      <LockBadge />
      <SessionGate signedOut={<SignInScreen />}>
        <PopupScreen />
      </SessionGate>
      <Doorways />
    </main>
  );
}

mount(<Popup />);
