'use client';
import { useStore } from 'zustand';
import type { AuthState } from '../modules/auth/auth.state';
import { useDopaminitaApp } from './context';

export function useAuthState(): AuthState {
  const auth = useDopaminitaApp().auth;
  return useStore(auth.store);
}
