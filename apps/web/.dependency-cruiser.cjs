/** Architecture fitness rules — see ARCHITECTURE.md. Run with: pnpm --filter @dopaminita/web arch */
module.exports = require('@dopaminita/tsconfig/depcruise/frontend-app.cjs')({
  product: 'consumer',
  platform: 'web',
  routes: 'src/routes',
  features: 'src/features',
});
