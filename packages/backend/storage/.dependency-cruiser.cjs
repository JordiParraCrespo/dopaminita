/** Architecture fitness rules — see .agents/rules/backend-packages.md. Run with: pnpm --filter @dopaminita/backend-storage arch */
module.exports = require('@dopaminita/tsconfig/depcruise/backend-package.cjs')({ name: 'storage' });
