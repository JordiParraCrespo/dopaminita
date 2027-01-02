import { AxeBuilder } from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/**
 * What somebody who cannot see well, has no mouse or listens to the page would
 * trip over, as far as a program can tell. A test goes on after a fault, so
 * that one run names them all.
 */
export async function expectForEverybody(page: Page, where: string): Promise<void> {
  // What is still coming in would be measured half faded. What moves for ever,
  // or with the scroll, is not waited for.
  await page.evaluate(async () => {
    const passing = document
      .getAnimations()
      .filter(
        ({ effect, timeline }) =>
          timeline === document.timeline &&
          effect?.getTiming().iterations !== Number.POSITIVE_INFINITY,
      );
    await Promise.allSettled(passing.map(({ finished }) => finished));
  });
  const { violations } = await new AxeBuilder({ page })
    // A menu is drawn at the end of the page, outside its parts, by Base UI.
    .disableRules('region')
    .analyze();
  const faults = violations.flatMap(({ id, nodes }) =>
    nodes.map(({ target, failureSummary }) => `${id}: ${target} ${failureSummary}`),
  );
  expect.soft(faults, where).toEqual([]);
}
