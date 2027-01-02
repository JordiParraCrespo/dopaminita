import path from 'node:path';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';

/** There is one .env, at the root of the monorepo. */
const ENV_DIR = path.resolve(import.meta.dirname, '../..');
const env = { ...loadEnv('production', ENV_DIR, ''), ...process.env };

/** Where this site is served, and where its buttons lead. */
const site = env.VITE_LANDING_URL || 'http://localhost:3004';
const addresses = {
  app: env.FRONTEND_URL || 'http://localhost:3000',
  iphone: env.VITE_IPHONE_APP_URL || null,
  chrome: env.VITE_CHROME_EXTENSION_URL || null,
};

export default defineConfig({
  site,
  output: 'static',
  i18n: { locales: ['en', 'es'], defaultLocale: 'en' },
  // The stylesheet goes in the page, so the first paint waits for no second request.
  build: { inlineStylesheets: 'always' },
  integrations: [
    // React draws the design system's marks while the site is built; no page loads it.
    react(),
    sitemap({ i18n: { defaultLocale: 'en', locales: { en: 'en', es: 'es' } } }),
  ],
  vite: {
    define: { __ADDRESSES__: JSON.stringify(addresses) },
    plugins: [tailwindcss()],
    // Astro asks for the newest of everything, which leaves an iPhone before iOS 18 without its glass.
    build: { cssTarget: ['chrome111', 'edge111', 'firefox128', 'safari16.4'] },
    // `node-linker=hoisted` leaves an older `cookie` where the build that draws
    // the pages looks for it, so Astro's own goes inside that build.
    environments: { prerender: { resolve: { noExternal: ['cookie'] } } },
  },
});
