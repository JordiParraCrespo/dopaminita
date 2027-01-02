import { createFileRoute } from '@tanstack/react-router';
import { AppsScreen } from '@/features/locks/screens/apps';

export const Route = createFileRoute('/_authenticated/apps')({ component: AppsPage });

function AppsPage() {
  return <AppsScreen />;
}
