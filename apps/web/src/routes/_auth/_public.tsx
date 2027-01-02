import { redirectSignedIn } from '@dopaminita/frontend-web';
import { createFileRoute } from '@tanstack/react-router';

/**
 * Signing in, signing up and the two password screens. Somebody who is signed
 * in has no business on any of them, and goes to the chat or to wherever the
 * `?redirect=` they arrived with says.
 */
export const Route = createFileRoute('/_auth/_public')({
  beforeLoad: ({ context, location }) => redirectSignedIn({ context, location, landing: '/home' }),
});
