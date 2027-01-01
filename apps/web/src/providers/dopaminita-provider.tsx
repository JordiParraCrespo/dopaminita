import { DopaminitaProvider } from '@dopaminita/frontend-core/react';
import type { ReactNode } from 'react';
import { app } from '@/lib/dopaminita';

export function DopaminitaAppProvider({ children }: { children: ReactNode }) {
  return <DopaminitaProvider app={app}>{children}</DopaminitaProvider>;
}
