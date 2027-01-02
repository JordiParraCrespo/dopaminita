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

test('from a page that is not there, the sections are on the home page', () => {
  for (const [page, home] of [
    ['404.html', 'index.html'],
    ['es/404/index.html', 'es/index.html'],
  ]) {
    const html = read(home);
    const targets = all(read(page), /href="(\/[^"]*#[^"]+)"/g).map((href) => href.split('#'));
    assert.ok(targets.length > 3);
    for (const [path, id] of targets) {
      assert.equal(`${path.slice(1)}index.html`, home);
      assert.match(html, new RegExp(` id="${id}"`));
    }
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
    const own = new Set(
      links.filter((link) => link.startsWith('/')).map((link) => link.split('#')[0]),
    );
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

const graphOf = (page) => {
  const found = all(read(page), /<script type="application\/ld\+json">([^<]+)<\/script>/g);
  assert.equal(found.length, 1, `${page} has one graph`);
  return JSON.parse(found[0])['@graph'];
};

test('a search reads the same questions and answers that people do', () => {
  for (const [page, language] of [
    ['index.html', 'en'],
    ['es/index.html', 'es'],
  ]) {
    const graph = graphOf(page);
    const asked = graph.find((node) => node['@type'] === 'FAQPage');
    assert.equal(asked.inLanguage, language);
    assert.deepEqual(
      asked.mainEntity.map(({ name, acceptedAnswer }) => [name, acceptedAnswer.text]),
      Object.values(words(language).questions.items).map(({ question, answer }) => [
        question,
        answer,
      ]),
    );
  }
});

test('what the graph points at is in the graph', () => {
  for (const page of PAGES) {
    const graph = graphOf(page);
    const ids = new Set(graph.map((node) => node['@id']));
    const pointers = graph
      .flatMap((node) => Object.values(node))
      .filter((value) => value?.['@id'])
      .map((value) => value['@id']);
    assert.ok(pointers.length > 0);
    for (const pointer of pointers) assert.ok(ids.has(pointer), `${page} has no ${pointer}`);
  }
});

test('the manifest and the text for machines say what is there', () => {
  const { name, icons } = JSON.parse(read('manifest.webmanifest'));
  assert.equal(name, 'Dopaminita');
  for (const { src } of icons) assert.ok(existsSync(new URL(`.${src}`, dist)), `no ${src}`);

  const text = read('llms.txt');
  const { questions, meta } = words('en');
  assert.ok(text.startsWith(`# Dopaminita\n\n> ${meta.description}`));
  for (const { question, answer } of Object.values(questions.items)) {
    assert.ok(text.includes(`### ${question}\n\n${answer}`), question);
  }
  const sites = all(text, /\]\((http[^)]+)\)/g).map((url) => new URL(url).pathname);
  assert.deepEqual(sites, ['/', '/es/']);
});

// A `client:*` directive would send React to every visitor.
test('the pages carry no framework, and little script', () => {
  for (const page of PAGES) {
    const html = read(page);
    assert.doesNotMatch(html, /<astro-island/);
    const sent = [
      ...all(html, /<script[^>]* src="\/([^"]+)"/g).map(read),
      // The structured data is a script by name only.
      ...all(html, /<script(?! type="application\/ld\+json")[^>]*>([^<]+)<\/script>/g),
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
