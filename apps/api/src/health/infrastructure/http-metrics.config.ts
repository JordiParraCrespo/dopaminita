import type { HttpMetricsOptions } from '@dopaminita/backend-core';

/**
 * Which `route` label each API route records under. Groups follow the product's
 * areas, not its URLs, so the label set stays under the budget
 * `HttpMetricsModule.register` enforces whatever the route count grows to; a
 * new controller under a known prefix is classified without an edit here, and
 * one under a new prefix fails `http-metrics.config.spec.ts` until it is given
 * a group.
 */
export const apiHttpMetricsOptions: HttpMetricsOptions = {
  prefix: '/api',
  // The probes and the scrape itself: recording them would measure the
  // monitoring, and every scrape would change what it scrapes.
  excludedTemplates: ['/v1/health', '/v1/ready', '/v1/metrics'],
  routes: [
    { templatePrefix: '/v1/health/capabilities', group: 'capabilities' },
    { templatePrefix: '/v1/profile', group: 'account' },
    { templatePrefix: '/v1/users', group: 'account' },
    { templatePrefix: '/v1/roles', group: 'admin' },
    { templatePrefix: '/v1/authz', group: 'admin' },
    { templatePrefix: '/v1/lock', group: 'lock' },
    { templatePrefix: '/v1/blocks', group: 'lock' },
    { templatePrefix: '/v1/guardians', group: 'lock' },
    { templatePrefix: '/v1/activity', group: 'lock' },
    { templatePrefix: '/v1/requests', group: 'requests' },
    { templatePrefix: '/v1/devices', group: 'devices' },
    { templatePrefix: '/v1/farewells', group: 'devices' },
    { templatePrefix: '/v1/invites', group: 'guardian' },
    { templatePrefix: '/v1/guardian', group: 'guardian' },
  ],
};
