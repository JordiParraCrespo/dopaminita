import { Card } from '@dopaminita/design-system-web';
import { SessionGate } from '@/features/auth/sections/session-gate';
import { SignIn } from '@/features/auth/sections/sign-in';
import { AsleepScreen } from '@/features/locks/screens/asleep';
import { SiteLock } from '@/features/locks/sections/site-lock';
import { mount } from '@/providers/mount';
import { refusedAddress } from '@/runtime/sites';

// Chrome loads this page anew for each address it refuses.
const address = refusedAddress(window.location.hash);

/** What Chrome shows in place of a site that is asleep (`background/rules.ts`). */
function Asleep() {
  return (
    <AsleepScreen address={address}>
      {address ? (
        <SessionGate
          signedOut={
            <Card size="lg" className="w-full text-left">
              <SignIn />
            </Card>
          }
        >
          <SiteLock address={address} />
        </SessionGate>
      ) : null}
    </AsleepScreen>
  );
}

mount(<Asleep />);
