import { readFileSync } from 'node:fs';
import path from 'node:path';
import en from '@dopaminita/translations/en/index.json' with { type: 'json' };
import es from '@dopaminita/translations/es/index.json' with { type: 'json' };
import { vendorChunks } from '@dopaminita/tsconfig/vite-chunks.mjs';
import tailwindcss from '@tailwindcss/vite';
import { TanStackRouterVite } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { defaultClientConditions, defineConfig, loadEnv, type Plugin } from 'vite';
import pkg from './package.json' with { type: 'json' };
import { sideBySide } from './vite-side-by-side';

/**
 * What the server says of a page and of its files, so that a test runs into it
 * before a visitor does.
 */
const server = readFileSync(path.resolve(import.meta.dirname, 'nginx.conf'), 'utf8');
const policy = /Content-Security-Policy "([^"]+)"/.exec(server)?.[1];
const kept = /\/assets\/" "([^"]+)"/.exec(server)?.[1];
if (!policy || !kept) throw new Error('nginx.conf no longer says what this reads from it');

const keepsFiles = (): Plugin => ({
  name: 'keeps-files',
  configurePreviewServer: ({ middlewares }) => {
    middlewares.use('/assets', (_, response, next) => {
      response.setHeader('Cache-Control', kept);
      next();
    });
  },
});

// There is one .env, at the monorepo root; a .env placed in apps/web is
// deliberately not read.
const envDir = path.resolve(import.meta.dirname, '../..');
const { FRONTEND_URL } = loadEnv('development', envDir, 'FRONTEND_URL');
const { hostname } = new URL(FRONTEND_URL || 'http://localhost:3000');

export default defineConfig({
  // Only VITE_-prefixed values reach the client bundle.
  envDir,
  // Busts the persisted query cache on release: a version bump drops entries
  // that may not match the new response shapes.
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    // For `index.html`, which speaks before the app and its catalogs are there.
    'import.meta.env.LATE_EN': JSON.stringify(en.public.late),
    'import.meta.env.LATE_ES': JSON.stringify(es.public.late),
  },
  plugins: [
    // Options in `tsr.config.json`, which `pnpm routes` reads as well.
    TanStackRouterVite(),
    react({
      // The React Compiler memoises components and hooks at build time, so
      // nothing here needs `useMemo`, `useCallback` or `memo` by hand. React 19
      // ships the runtime it needs; `babel-plugin-react-compiler` is the
      // plugin's peer and the only addition.
      compiler: true,
    }),
    tailwindcss(),
    sideBySide(),
    keepsFiles(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
    // One i18next, the one main.tsx initializes. It declares TypeScript as a
    // peer, and packages that compile with different versions of it each get a
    // copy. Without this a package's useTranslation() finds no instance: `t`
    // returns keys and `i18n.exists` is undefined.
    dedupe: ['i18next', 'react-i18next'],
    // `@dopaminita/shared` builds to CommonJS for the API's sake, and a CommonJS
    // `require('zod')` drags in all of Zod 4 (every locale) beside the copy the
    // frontend packages import as ESM. Its `dopaminita-source` export hands the
    // bundler the TypeScript source instead, so one tree-shaken Zod ships.
    conditions: ['dopaminita-source', ...defaultClientConditions],
  },
  optimizeDeps: {
    // Workspace packages are linked, not installed, so dev has to be told to
    // pre-bundle this CommonJS entrypoint into ESM.
    include: [
      '@dopaminita/shared/constants/lock',
      '@dopaminita/shared/schemas/auth',
      '@dopaminita/shared/schemas/domain-name',
      '@dopaminita/shared/schemas/guardian',
      '@dopaminita/shared/schemas/lock',
      '@dopaminita/shared/schemas/profile',
    ],
  },
  build: {
    modulePreload: { polyfill: false },
    rollupOptions: {
      // One chunk per library instead of one chunk for all of them, so a
      // release invalidates app code and leaves the dependencies cached. See
      // the note in `@dopaminita/tsconfig/vite-chunks.mjs`.
      output: { manualChunks: vendorChunks },
    },
    commonjsOptions: {
      // `@dopaminita/shared` builds to CommonJS for the API's sake. Its `dist` sits
      // outside `node_modules`, so the interop plugin skips it by default and
      // Rollup cannot see the named exports.
      include: [/node_modules/, /packages[\\/]shared[\\/]dist/],
    },
  },
  server: {
    port: 3000,
    // With the name this computer has in its network, phones there can open it
    // as well, which is how an iPhone and a guardian try it without a server.
    host: hostname !== 'localhost',
    allowedHosts: [hostname],
    proxy: {
      '/api': {
        // Reuse the API's canonical URL when development needs isolated ports
        // (for example parallel agent sessions); the browser remains
        // same-origin and keeps cookie auth identical to the default setup.
        target: process.env.BETTER_AUTH_URL ?? 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  preview: { headers: { 'Content-Security-Policy': policy } },
});
