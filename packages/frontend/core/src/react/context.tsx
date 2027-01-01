'use client';
import type { ReactNode } from 'react';
import { createContext, useContext } from 'react';
import type { DopaminitaApp } from '../di/dopaminita-app';

const DopaminitaContext = createContext<DopaminitaApp | null>(null);

export function DopaminitaProvider({ app, children }: { app: DopaminitaApp; children: ReactNode }) {
  return <DopaminitaContext.Provider value={app}>{children}</DopaminitaContext.Provider>;
}

export function useDopaminitaApp(): DopaminitaApp {
  const app = useContext(DopaminitaContext);
  if (!app) throw new Error('useDopaminitaApp must be used within <DopaminitaProvider>');
  return app;
}
