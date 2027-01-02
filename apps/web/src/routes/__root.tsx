import { PageViewTracker } from '@dopaminita/frontend-web';
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router';
import type { RouterContext } from '@/app';

export const Route = createRootRouteWithContext<RouterContext>()({ component: RootLayout });

function RootLayout() {
  return (
    <>
      <PageViewTracker />
      <Outlet />
    </>
  );
}
