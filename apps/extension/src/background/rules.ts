import { withoutAccess } from '@/runtime/access';
import { webAppUrl } from '@/runtime/env';
import { asleepUrl } from '@/runtime/sites';

type Rule = chrome.declarativeNetRequest.Rule;

const SHOW_PAGE = 1;
const REFUSE = 2;

/**
 * Chrome's own rules, which hold while this worker sleeps. One answers a site
 * with our page. That takes access to the site, so the other refuses those we
 * have none to: a door with no doorman is still shut.
 */
export function rulesFor(domains: readonly string[], noAccess: readonly string[]): Rule[] {
  const withPage = domains.filter((domain) => !noAccess.includes(domain));
  const resourceTypes = ['main_frame' as chrome.declarativeNetRequest.ResourceType];
  // Somebody will block the site their guardians answer from. Not with this.
  const excludedRequestDomains = [new URL(webAppUrl).hostname];

  const rules: Rule[] = [
    {
      id: SHOW_PAGE,
      priority: 1,
      action: {
        type: 'redirect' as chrome.declarativeNetRequest.RuleActionType,
        redirect: { regexSubstitution: asleepUrl('\\0') },
      },
      condition: {
        requestDomains: withPage,
        excludedRequestDomains,
        regexFilter: '^.+$',
        resourceTypes,
      },
    },
    {
      id: REFUSE,
      priority: 1,
      action: { type: 'block' as chrome.declarativeNetRequest.RuleActionType },
      condition: { requestDomains: [...noAccess], excludedRequestDomains, resourceTypes },
    },
  ];
  // A rule with no domain in it would be a rule for every site there is.
  return rules.filter(({ condition }) => condition.requestDomains?.length);
}

/** The same whatever order Chrome hands the keys back in. */
const fingerprint = (rules: readonly Rule[]) =>
  JSON.stringify(rules, (_, value) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)))
      : value,
  );

/** Puts exactly these sites to sleep, and wakes every other. */
export async function shut(domains: readonly string[]): Promise<void> {
  const rules = rulesFor(domains, await withoutAccess(domains));
  const before = await chrome.declarativeNetRequest.getDynamicRules();
  // Chrome empties its memory cache each time the rules change, and this runs every minute.
  if (fingerprint(before.sort((a, b) => a.id - b.id)) === fingerprint(rules)) return;
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: before.map(({ id }) => id),
    addRules: rules,
  });
}
