export type Theme = 'light' | 'dark';
/** What a person picked; `system` leaves it to their device. */
export type ThemeChoice = Theme | 'system';

/** Where this device keeps its own choice. `public/theme-init.js` reads it before the first paint. */
export const THEME_STORAGE_KEY = 'theme';

/** The theme this device picked for itself, or null while it follows the system. */
export function readStoredTheme(): Theme | null {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return stored === 'dark' || stored === 'light' ? stored : null;
  } catch {
    return null;
  }
}

export function storeTheme(choice: ThemeChoice): void {
  try {
    if (choice === 'system') localStorage.removeItem(THEME_STORAGE_KEY);
    else localStorage.setItem(THEME_STORAGE_KEY, choice);
  } catch {
    // No storage: the choice lasts as long as the page.
  }
}
