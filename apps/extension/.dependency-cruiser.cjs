/**
 * Architecture fitness rules — see ARCHITECTURE.md. Run with: pnpm --filter @dopaminita/extension arch
 *
 * The app rules every frontend app shares, with `src/entrypoints` as the
 * routes (each page composes), plus the extension's own: Chrome runs this code
 * in contexts that cannot reach each other's memory and do not have the same
 * APIs, so the directories that hold each context are import boundaries.
 */
const base = require('@dopaminita/tsconfig/depcruise/frontend-app.cjs')({
  product: 'consumer',
  platform: 'web',
  routes: 'src/entrypoints',
  features: 'src/features',
});

const REACT = ['node_modules/react/', 'node_modules/react-dom/'];

module.exports = {
  ...base,
  forbidden: [
    ...base.forbidden,
    {
      name: 'runtime-is-the-floor',
      comment:
        'src/runtime/ is the only code that touches chrome.*, and everything else builds on it. It renders nothing and knows no page or worker above it.',
      severity: 'error',
      from: { path: '^src/runtime/' },
      to: {
        path: ['^src/(background|entrypoints|features|lib|providers)/', ...REACT],
        dependencyTypesNot: ['type-only'],
      },
    },
    {
      name: 'worker-holds-no-pages',
      comment:
        "The service worker has no DOM and runs no React. It builds on the runtime, the generated API client and what a lock means (the product package's light entry); a page, a feature or the kernel in its bundle would be code that cannot run there.",
      severity: 'error',
      from: { path: '^src/background/' },
      to: {
        path: [
          '^src/(entrypoints|features|lib|providers)/',
          'packages/frontend/(?!api-client/|consumer/(src|dist)/lock\\.)',
          ...REACT,
        ],
        dependencyTypesNot: ['type-only'],
      },
    },
    {
      name: 'pages-ask-the-worker',
      comment:
        "A page never imports the worker's modules: it asks it, through the protocol in src/runtime/protocol.ts.",
      severity: 'error',
      from: { path: '^src/(entrypoints|features|lib|providers)/' },
      to: { path: '^src/background/', dependencyTypesNot: ['type-only'] },
    },
  ],
};
