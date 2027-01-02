import { readFileSync } from 'node:fs';
import path from 'node:path';
import { locales } from '@dopaminita/translations/locales';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defaultClientConditions, defineConfig, loadEnv, type Plugin } from 'vite';
import { defineManifest } from './manifest.config.ts';
import pkg from './package.json' with { type: 'json' };

/**
 * One config, two bundles, because Chrome runs this extension in two kinds of
 * context and each wants a different file:
 *
 * - `pages` — the popup, the asleep page and the options page: ordinary ES
 *   modules sharing chunks, React and the design system.
 * - `background` — the service worker. One ES module with every import inlined:
 *   a worker may not `import()` at all, and a chunk shared with the pages
 *   would carry their DOM assumptions into a context that has no DOM.
 *
 * `scripts/build.mjs` runs them in order (`EXTENSION_TARGET`), and writes them
 * into one `dist/` that is the unpacked extension.
 */
const target = (process.env.EXTENSION_TARGET ?? 'pages') as 'pages' | 'background';

const root = path.resolve(import.meta.dirname, '../..');

/**
 * `manifest.json` and `_locales/`, emitted with the pages.
 *
 * `_locales` holds what Chrome itself shows (the store listing, the toolbar
 * title, the shortcut list) and what the service worker says in a notification.
 * Both are read from `@dopaminita/translations` (`extension.chrome`), so
 * the copy has one home and one review, like every other string in the repo.
 */
function extensionManifest(env: Record<string, string>): Plugin {
  return {
    name: 'dopaminita:extension-manifest',
    generateBundle() {
      const manifest = defineManifest({
        version: pkg.version,
        apiUrl: env.EXTENSION_PUBLIC_API_URL || 'http://localhost:3001',
        publicKey: env.EXTENSION_PUBLIC_KEY || undefined,
      });
      this.emitFile({
        type: 'asset',
        fileName: 'manifest.json',
        source: `${JSON.stringify(manifest, null, 2)}\n`,
      });

      for (const locale of locales) {
        // The area files, read from disk: the config is loaded by Node, which
        // the package's TypeScript barrel (directory imports) is not written for.
        const area = (name: string) =>
          JSON.parse(
            readFileSync(path.join(root, 'packages/translations', locale, `${name}.json`), 'utf8'),
          );
        const { chrome } = area('extension') as { chrome: Record<string, string> };
        // A notification says what a guardian answered, and no page is open then.
        const { replies } = area('lock') as { replies: Record<string, string> };
        const entries = [
          ...Object.entries(chrome),
          ...Object.entries(replies).map(([key, text]) => [`reply_${key}`, text]),
        ].map(([key, message]) => [key, { message }]);
        this.emitFile({
          type: 'asset',
          fileName: `_locales/${locale}/messages.json`,
          source: `${JSON.stringify(Object.fromEntries(entries), null, 2)}\n`,
        });
      }
    },
  };
}

/**
 * Vite writes out the pictures of a module before it finds that nothing uses
 * it. Every guardian's clips would be in the package, for a page that only
 * shows their faces.
 */
function withoutUnusedPictures(): Plugin {
  return {
    name: 'dopaminita:unused-pictures',
    enforce: 'post',
    generateBundle(_, bundle) {
      const text = Object.values(bundle)
        .map((file) => (file.type === 'chunk' ? file.code : file.source))
        .filter((source) => typeof source === 'string')
        .join('\n');
      for (const fileName of Object.keys(bundle)) {
        if (fileName.endsWith('.webp') && !text.includes(path.basename(fileName))) {
          delete bundle[fileName];
        }
      }
    },
  };
}

export default defineConfig(({ mode }) => {
  // There is one .env, at the monorepo root. Only EXTENSION_PUBLIC_* reaches
  // the bundle: a prefix of its own, so a VITE_* meant for the web app never
  // ships inside an extension package that anyone can unzip.
  const env = loadEnv(mode, root, 'EXTENSION_PUBLIC_');

  const shared = {
    envDir: root,
    envPrefix: 'EXTENSION_PUBLIC_',
    define: { __APP_VERSION__: JSON.stringify(pkg.version) },
    resolve: {
      alias: { '@': path.resolve(import.meta.dirname, './src') },
      // One i18next for the whole page, and one Zod without its fifty
      // languages — see apps/web/vite.config.ts.
      dedupe: ['i18next', 'react-i18next'],
      conditions: ['dopaminita-source', ...defaultClientConditions],
    },
  };

  if (target === 'background') {
    return {
      ...shared,
      // Static assets belong to the pages build.
      publicDir: false,
      build: {
        outDir: 'dist',
        emptyOutDir: false,
        target: 'chrome120',
        minify: mode === 'production',
        sourcemap: mode !== 'production',
        lib: {
          entry: path.resolve(import.meta.dirname, 'src/background/index.ts'),
          formats: ['es'],
          fileName: () => 'background.js',
        },
        rolldownOptions: { output: { codeSplitting: false } },
      },
    };
  }

  return {
    ...shared,
    plugins: [
      react({
        // The React Compiler, as in every app: no `useMemo`, `useCallback` or
        // `memo` by hand. See .agents/rules/frontend-architecture.md.
        compiler: true,
      }),
      tailwindcss(),
      extensionManifest(env),
      withoutUnusedPictures(),
    ],
    optimizeDeps: {
      include: ['@dopaminita/shared/schemas/auth'],
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      target: 'chrome120',
      sourcemap: mode !== 'production',
      // Extension pages load from disk; there is no network to preload over,
      // and the polyfill is an inline-script-shaped thing the CSP forbids.
      modulePreload: { polyfill: false },
      rollupOptions: {
        input: {
          popup: path.resolve(import.meta.dirname, 'popup.html'),
          asleep: path.resolve(import.meta.dirname, 'asleep.html'),
          options: path.resolve(import.meta.dirname, 'options.html'),
        },
      },
      commonjsOptions: {
        // `@dopaminita/shared` builds to CommonJS for the API's sake — see
        // apps/web/vite.config.ts.
        include: [/node_modules/, /packages[\\/]shared[\\/]dist/],
      },
    },
  };
});
