import { createFileRoute, useLocation, useNavigate } from '@tanstack/react-router';
import { JoinScreen } from '@/features/guardianship/screens/join';

/** Where an invitation opens. Its token is in the fragment, which no server ever sees. */
export const Route = createFileRoute('/g/join')({ component: JoinPage });

function JoinPage() {
  const token = useLocation({ select: ({ hash }) => hash });
  const navigate = useNavigate();

  return (
    <JoinScreen
      key={token}
      token={token}
      onJoined={(guardianId) =>
        // Not one to go back to: the link is used.
        navigate({ to: '/g/$guardianId', params: { guardianId }, replace: true })
      }
    />
  );
}
