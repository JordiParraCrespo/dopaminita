/**
 * What every web surface shares below its routes, by concern. Each concern has
 * the kind directories a feature has; `.dependency-cruiser.cjs` says which may
 * import which. Nothing here imports the product package: a component that
 * needs one of its hooks is a feature.
 */
export * from './analytics';
export * from './auth';
export * from './chat';
export * from './forms';
export * from './i18n';
export * from './layout';
export * from './lock';
export * from './mascot';
export * from './platform';
export * from './services';
export * from './shell';
export * from './theme';
