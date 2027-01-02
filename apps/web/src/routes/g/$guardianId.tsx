import { createFileRoute } from '@tanstack/react-router';
import { GuardianScreen } from '@/features/guardianship/screens/guardian';

export const Route = createFileRoute('/g/$guardianId')({
  // `from` lets the copy on the Home Screen in, which has none of the browser's cookies.
  validateSearch: ({ from }: Record<string, unknown>): { from?: string } => ({
    from: typeof from === 'string' ? from : undefined,
  }),
  component: GuardianPage,
});

function GuardianPage() {
  const { guardianId } = Route.useParams();
  const { from } = Route.useSearch();

  return <GuardianScreen key={guardianId} guardianId={guardianId} handOff={from} />;
}
