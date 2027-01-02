// Reads the pages the build wrote (`dist/`), which Turborepo makes first.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const dist = new URL('../dist/', import.meta.url);
const read = (file) => readFileSync(new URL(file, dist), 'utf8');
const all = (html, pattern) => [...html.matchAll(pattern)].map((match) => match[1]);

const HOMES = ['index.html', 'es/index.html'];
const PAGES = [...HOMES, '404.html', 'es/404/index.html'];

const words = (language) =>
  JSON.parse(
    readFileSync(
      new URL(`../../../packages/translations/${language}/landing.json`, import.meta.url),
      'utf8',
    ),
  );
const keys = (value, path = '') =>
  typeof value === 'string'
    ? [path]
    : Object.entries(value).flatMap(([key, inner]) => keys(inner, `${path}.${key}`));

test('a section a link goes to is on the page', () => {
  for (const page of HOMES) {
    const html = read(page);
    const ids = new Set(all(html, / id="([^"]+)"/g));
    const targets = all(html, /href="#([^"]+)"/g);
    assert.ok(targets.length > 4);
    for (const target of targets) assert.ok(ids.has(target), `${page} has no "${target}"`);
  }
});

test('what belongs to the app is linked at the app’s address', () => {
  for (const page of PAGES) {
    const links = all(read(page), /<a[^>]* href="([^"]+)"/g);
    for (const path of ['/login', '/register', '/privacy', '/terms']) {
      const found = links.filter((link) => link.endsWith(path));
      assert.ok(found.length > 0, `${page} does not link to ${path}`);
      for (const link of found) assert.match(link, /^https?:\/\//);
    }
    const own = new Set(links.filter((link) => link.startsWith('/')));
    assert.deepEqual([...own].sort(), ['/', '/es/']);
  }
});

test('every page is in its language and names the other', () => {
  assert.match(read('index.html'), /<html lang="en"/);
  assert.match(read('es/index.html'), /<html lang="es"/);
  for (const page of HOMES) {
    const html = read(page);
    for (const language of ['en', 'es', 'x-default']) {
      assert.match(html, new RegExp(`rel="alternate" hreflang="${language}" href="http`));
    }
  }
  assert.doesNotMatch(read('404.html'), /rel="canonical"/);
});

test('both languages say the same things, and none is empty', () => {
  const [en, es] = ['en', 'es'].map(words);
  assert.deepEqual(keys(es).sort(), keys(en).sort());
  for (const page of PAGES) {
    assert.doesNotMatch(read(page), /\{\{|>undefined<|\[object Object\]/, page);
  }
});

test('a picture, a font or an icon that a page names is in the build', () => {
  const styles = PAGES.map(read).flatMap((html) => all(html, /url\(["']?(\/[^"')]+)/g));
  for (const page of PAGES) {
    const html = read(page);
    const files = [
      ...all(html, /<(?:img|source|script)[^>]* src="(\/[^"]+)"/g),
      ...all(html, /data-hero-clip="(\/[^"]+)"/g),
      ...all(html, /<link[^>]* href="(\/[^"]+\.\w+)"/g),
      ...all(html, /srcset="([^"]+)"/g).flatMap((set) =>
        set.split(',').map((part) => part.trim().split(' ')[0]),
      ),
      ...all(html, /property="og:image" content="([^"]+)"/g).map((url) => new URL(url).pathname),
      ...styles,
    ];
    assert.ok(files.length > 5);
    for (const file of files) assert.ok(existsSync(new URL(`.${file}`, dist)), `no ${file}`);
  }
});

// A `client:*` directive would send React to every visitor.
test('the pages carry no framework, and little script', () => {
  for (const page of PAGES) {
    const html = read(page);
    assert.doesNotMatch(html, /<astro-island/);
    const sent = [
      ...all(html, /<script[^>]* src="\/([^"]+)"/g).map(read),
      ...all(html, /<script[^>]*>([^<]+)<\/script>/g),
    ];
    assert.ok(sent.length > 0);
    const weight = sent.join('').length;
    assert.ok(weight < 8000, `${page} sends ${weight} characters of script`);
  }
});

test('the page waits for nothing heavy: what moves comes later', () => {
  for (const page of HOMES) {
    const html = read(page);
    const eager = all(html, /(<img[^>]*>)/g).filter((tag) => !tag.includes('loading="lazy"'));
    assert.equal(eager.length, 1, 'only the plush at the top is asked for at once');
    assert.match(eager[0], /fetchpriority="high"/);
  }
});
