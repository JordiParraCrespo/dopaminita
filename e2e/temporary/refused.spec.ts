import { ownerWith } from '../../support/lock';
import { test } from '../../support/web';

test('what a guardian’s page is refused', async ({ browser }) => {
  const { guardians } = await ownerWith(browser);
  const [mum] = guardians;
  mum.on('console', (m) => console.log(`REFUSED ${m.type()} ${m.text()} @ ${m.location().url}`));
  mum.on('response', async (r) => {
    if (!r.url().includes('/api/')) return;
    const h = await r.request().allHeaders();
    console.log(`REFUSED ${r.status()} ${r.request().method()} ${r.url()} type=${r.request().resourceType()} cookie=${Boolean(h.cookie)} dest=${h['sec-fetch-dest']}`);
  });
  await mum.goto(new URL(mum.url()).pathname);
  await mum.waitForLoadState('networkidle');
  await mum.waitForTimeout(3000);
});
