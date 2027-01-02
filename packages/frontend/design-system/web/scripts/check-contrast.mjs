/**
 * Fails when something written cannot be read on what it is written on: less
 * than 4.5 to 1, which WCAG asks of text this size. It measures the tokens of
 * `globals.css`, in light, in dark and in a dark dialog, where the surfaces are
 * others.
 *
 * Run: `pnpm --filter @dopaminita/design-system-web test`
 */
import { readFileSync } from 'node:fs';

const LEAST = 4.5;
const css = readFileSync(new URL('../src/styles/globals.css', import.meta.url), 'utf8');

function tokens(selector) {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`globals.css has no \`${selector}\``);
  const block = css.slice(start, css.indexOf('\n  }', start));
  return Object.fromEntries(
    [...block.matchAll(/^\s*--([\w-]+):\s*([^;]+);/gm)].map(([, name, value]) => [name, value]),
  );
}

const light = tokens(':root');
const dark = { ...light, ...tokens('[data-theme="dark"]') };
const darkDialog = { ...dark, ...tokens('[data-surface="panel"])') };

const PAGE = ['surface-canvas', 'surface-card', 'chrome-bg'];
const STATUSES = ['status-active', 'status-paused', 'status-ended', 'status-draft'];
const WRITTEN = {
  'ink-900': [...PAGE, 'surface-sunken', 'surface-hover'],
  'ink-600': [...PAGE, 'surface-sunken'],
  'ink-400': PAGE,
  'accent-blue': PAGE,
  'on-bubble-own': ['bubble-own'],
  'on-inverse': ['surface-inverse'],
  ...Object.fromEntries(STATUSES.map((status) => [status, PAGE])),
};

/** Red, green, blue and how much of it there is. */
function colour(value) {
  if (value.startsWith('#'))
    return [1, 3, 5].map((at) => Number.parseInt(value.slice(at, at + 2), 16));
  return value.match(/[\d.]+/g).map(Number);
}

const over = ([r, g, b, alpha = 1], under) =>
  [r, g, b].map((part, index) => part * alpha + under[index] * (1 - alpha));

function luminance(rgb) {
  const [r, g, b] = rgb.map((part) => {
    const share = part / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(one, other) {
  const [less, more] = [luminance(one), luminance(other)].sort((a, b) => a - b);
  return (more + 0.05) / (less + 0.05);
}

const failures = [];
for (const [theme, all] of Object.entries({ light, dark, 'dark dialog': darkDialog })) {
  for (const [ink, surfaces] of Object.entries(WRITTEN)) {
    for (const surface of surfaces) {
      const under = colour(all[surface]);
      const grounds = { [surface]: under };
      // A badge and a button that deletes are written on a tint of their own colour.
      const tint = all[`${ink}-bg`];
      if (tint) grounds[`its tint on ${surface}`] = over(colour(tint), under);
      for (const [name, ground] of Object.entries(grounds)) {
        const ratio = contrast(colour(all[ink]), ground);
        if (ratio < LEAST) failures.push(`${theme}: ${ink} on ${name} is ${ratio.toFixed(2)} to 1`);
      }
    }
  }
}

if (failures.length > 0) {
  console.error(`These cannot be read well (${LEAST} to 1 at least):\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log('Everything written can be read on what it is written on.');
