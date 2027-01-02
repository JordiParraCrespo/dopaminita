/**
 * Dependency-cruiser rules for a domain package: the kernel
 * (`packages/frontend/core`) and the product (`packages/frontend/consumer`),
 * which builds on it. Both are platform-free, and `modules/` never knows React.
 *
 * @param {object} options
 * @param {'core' | 'consumer'} options.role
 */
module.exports = function frontendDomain({ role }) {
  const knowsNoProduct = {
    name: 'kernel-knows-no-product',
    comment: 'The product builds on the kernel, so the kernel never imports it.',
    severity: 'error',
    from: {},
    to: { path: 'packages/frontend/consumer/' },
  };
  return {
    forbidden: [
      {
        name: 'no-circular',
        severity: 'error',
        from: {},
        to: { circular: true, viaOnly: { dependencyTypesNot: ['type-only'] } },
      },
      {
        name: 'domain-knows-no-react',
        comment:
          'modules/ is entities, repositories and services. React lives in react/, which imports modules/ and never the other way round.',
        severity: 'error',
        from: { path: '^src/modules/' },
        to: { path: ['^src/react/', 'node_modules/react/', 'node_modules/@tanstack/react-query/'] },
      },
      ...(role === 'core' ? [knowsNoProduct] : []),
      {
        name: 'domain-knows-no-platform',
        comment: 'The pages and the extension both build on this: no DOM, no router, no kit.',
        severity: 'error',
        from: {},
        to: {
          path: [
            'packages/frontend/(web|design-system)/',
            'node_modules/(react-dom|@tanstack/react-router)/',
          ],
        },
      },
    ],
    options: {
      doNotFollow: { path: 'node_modules|^../' },
      tsConfig: { fileName: 'tsconfig.json' },
      // 'specify' keeps type-only imports apart from value imports, so a lib/
      // file may name `ReactNode` without being told it renders.
      tsPreCompilationDeps: 'specify',
      enhancedResolveOptions: {
        exportsFields: ['exports'],
        conditionNames: ['import', 'require', 'types', 'default'],
      },
      reporterOptions: { text: { highlightFocused: true } },
    },
  };
};
