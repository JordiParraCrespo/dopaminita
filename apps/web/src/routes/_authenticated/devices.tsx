import { createFileRoute } from '@tanstack/react-router';
import { DevicesScreen } from '@/features/locks/screens/devices';

export const Route = createFileRoute('/_authenticated/devices')({ component: DevicesPage });

function DevicesPage() {
  return <DevicesScreen />;
}
