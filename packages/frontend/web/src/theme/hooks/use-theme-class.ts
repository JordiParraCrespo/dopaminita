import { useEffect } from 'react';
import type { Theme } from '../lib/theme-choice';

/** Keeps `<html>` in step, where the `dark` variant and everything portalled read the theme. */
export function useThemeClass(theme: Theme): void {
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.classList.toggle('light', theme === 'light');
  }, [theme]);
}
