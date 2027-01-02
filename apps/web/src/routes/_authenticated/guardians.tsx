import { createFileRoute } from '@tanstack/react-router';
import { GuardiansScreen } from '@/features/locks/screens/guardians';

export const Route = createFileRoute('/_authenticated/guardians')({ component: GuardiansPage });

function GuardiansPage() {
  return <GuardiansScreen />;
}
