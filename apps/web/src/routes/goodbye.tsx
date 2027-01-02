import { createFileRoute, useLocation } from '@tanstack/react-router';
import { GoodbyeScreen } from '@/features/locks/screens/goodbye';

/** Where Chrome goes once the extension was removed. */
export const Route = createFileRoute('/goodbye')({ component: GoodbyePage });

function GoodbyePage() {
  const token = useLocation({ select: ({ hash }) => hash });

  return <GoodbyeScreen token={token} />;
}
