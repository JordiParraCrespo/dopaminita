import { redirectSignedOut } from '@dopaminita/frontend-web';
import { createFileRoute, Outlet } from '@tanstack/react-router';
import { OwnerShell } from '@/features/locks/sections/owner-shell';

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: ({ context, location }) => redirectSignedOut({ context, location }),
  component: OwnerPages,
});

function OwnerPages() {
  return (
    <OwnerShell>
      <Outlet />
    </OwnerShell>
  );
}
