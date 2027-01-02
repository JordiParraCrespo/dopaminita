import { createContext, type ReactNode, useContext, useState } from 'react';
import { useSystemTheme } from '../hooks/use-system-theme';
import { useThemeClass } from '../hooks/use-theme-class';
import { readStoredTheme, storeTheme, type Theme, type ThemeChoice } from '../lib/theme-choice';

const ThemeContext = createContext<{
  /** What is on screen. */
  theme: Theme;
  /** What was picked, which may be "as my device". */
  choice: ThemeChoice;
  setTheme: (choice: ThemeChoice) => void;
}>({ theme: 'light', choice: 'system', setTheme: () => {} });

/** The device's theme, until this device is told otherwise. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [choice, setChoice] = useState<ThemeChoice>(() => readStoredTheme() ?? 'system');
  const system = useSystemTheme();
  const theme = choice === 'system' ? system : choice;
  useThemeClass(theme);

  const setTheme = (next: ThemeChoice) => {
    setChoice(next);
    storeTheme(next);
  };

  return (
    <ThemeContext.Provider value={{ theme, choice, setTheme }}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
