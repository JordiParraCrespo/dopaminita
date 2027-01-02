import { useLogout } from '@dopaminita/frontend-core/react';
import { useNavigate } from '@tanstack/react-router';

/** Signs this browser out, and leaves it where the next person would start. */
export function useSignOut() {
  const navigate = useNavigate();
  const logout = useLogout({
    onSuccess: () => navigate({ to: '/login', search: {}, replace: true }),
  });
  return { signOut: () => logout.mutate(), isPending: logout.isPending };
}
