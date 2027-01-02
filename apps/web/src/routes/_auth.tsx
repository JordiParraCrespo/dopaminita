import { AuthLayout } from '@dopaminita/frontend-web';
import { createFileRoute, Outlet } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

/** The page around the sign-in screens. Who may be on them is `_public`'s to say. */
export const Route = createFileRoute('/_auth')({
  component: AuthPage,
});

function AuthPage() {
  const { t } = useTranslation();

  return (
    <AuthLayout
      links={[
        { to: '/privacy', label: t('public.navigation.privacy') },
        { to: '/terms', label: t('public.navigation.terms') },
      ]}
    >
      <Outlet />
    </AuthLayout>
  );
}
