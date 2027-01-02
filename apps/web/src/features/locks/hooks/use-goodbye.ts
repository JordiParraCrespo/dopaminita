import { useSayGoodbye } from '@dopaminita/frontend-consumer/react';
import { useEffect } from 'react';

/** Reports the device a goodbye page was opened for. */
export function useGoodbye(token: string) {
  const goodbye = useSayGoodbye();
  const { mutate } = goodbye;

  // Chrome opens this page after the extension is gone: nobody is left to press anything.
  useEffect(() => {
    if (token) mutate(token);
  }, [token, mutate]);

  return goodbye;
}
