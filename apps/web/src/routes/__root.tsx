import { PageViewTracker } from '@dopaminita/frontend-web';
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router';
import type { RouterContext } from '@/app';
import { NotFoundScreen } from '@/features/public/screens/not-found';

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
  notFoundComponent: NotFoundScreen,
});

function RootLayout() {
  return (
    <>
      <PageViewTracker />
      <Outlet />
    </>
  );
}
