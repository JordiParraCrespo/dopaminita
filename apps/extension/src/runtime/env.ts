/** Where the extension talks to, baked in at build time from the root `.env`. */
export const apiBaseUrl = import.meta.env.EXTENSION_PUBLIC_API_URL || 'http://localhost:3001';

/** The web app: where the lock is set up, and where a guardian answers. */
export const webAppUrl = import.meta.env.EXTENSION_PUBLIC_WEB_URL || 'http://localhost:3000';
