import { useState } from 'react';

/** A picture that did not come leaves nothing behind, where a browser would draw a torn one. */
export function useLostPicture(src: string) {
  const [lost, setLost] = useState('');
  return { hidden: lost === src, onError: () => setLost(src) };
}
