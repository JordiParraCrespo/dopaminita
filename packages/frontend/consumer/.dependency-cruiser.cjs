/** Architecture fitness rules — see packages/frontend/ARCHITECTURE.md. Run with: pnpm --filter @dopaminita/frontend-consumer arch */
module.exports = require('@dopaminita/tsconfig/depcruise/frontend-domain.cjs')({
  role: 'consumer',
});
