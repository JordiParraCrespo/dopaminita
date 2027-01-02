/** Who may import whom among the kit's concerns. Run with: pnpm --filter @dopaminita/frontend-web arch */
module.exports = require('@dopaminita/tsconfig/depcruise/frontend-kit.cjs')({
  leaves: ['platform', 'theme', 'analytics', 'forms', 'mascot', 'services'],
  middle: ['i18n', 'chat', 'layout'],
  top: ['lock', 'shell', 'auth'],
});
