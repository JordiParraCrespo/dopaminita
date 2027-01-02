import { createFileRoute } from '@tanstack/react-router';
import { GoodbyeScreen } from '@/features/locks/screens/goodbye';

/** Where Chrome goes once the extension was removed. The token of the device is in the fragment. */
export const Route = createFileRoute('/goodbye')({
  beforeLoad: ({ location }) => ({ token: location.hash }),
  component: GoodbyePage,
});

function GoodbyePage() {
  const { token } = Route.useRouteContext();

  return <GoodbyeScreen token={token} />;
}
