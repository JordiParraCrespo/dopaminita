import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => JSON.parse(readFileSync(join(root, file), 'utf8'));
const namespaces = read('namespaces.json');

const isLocale = (entry) => entry.isDirectory() && /^[a-z]{2}$/.test(entry.name);
const [first, ...others] = readdirSync(root, { withFileTypes: true })
  .filter(isLocale)
  .map((entry) => entry.name)
  .sort();

/** `{ 'lock.ask.title': 'Ask' }`, the landing included. */
function phrases(locale) {
  const flat = {};
  const visit = (node, path) => {
    for (const [key, value] of Object.entries(node)) {
      if (typeof value === 'object') visit(value, [...path, key]);
      else flat[[...path, key].join('.')] = value;
    }
  };
  for (const area of [...namespaces, 'landing']) visit(read(`${locale}/${area}.json`), [area]);
  return flat;
}

/** Languages do not have the same plurals: `few` is a key in Polish and not in English. */
const plain = (key) => key.replace(/_(zero|one|two|few|many|other)$/, '');
const names = (flat) => [...new Set(Object.keys(flat).map(plain))].sort();
const blanks = (phrase) => [...phrase.matchAll(/{{\s*(\w+)/g)].map(([, name]) => name).sort();

const english = phrases(first);

for (const locale of others) {
  const translated = phrases(locale);

  test(`${locale} says everything that ${first} says, and nothing else`, () => {
    assert.deepEqual(names(translated), names(english));
  });

  test(`${locale} leaves the same blanks to fill in as ${first}`, () => {
    for (const [key, phrase] of Object.entries(translated)) {
      if (key in english) assert.deepEqual(blanks(phrase), blanks(english[key]), key);
    }
  });
}

for (const locale of [first, ...others]) {
  test(`${locale} has no empty phrase`, () => {
    for (const [key, phrase] of Object.entries(phrases(locale))) {
      assert.notEqual(phrase.trim(), '', key);
    }
  });

  test(`${locale}/index.json is what \`assemble\` makes`, () => {
    const areas = namespaces.map((area) => [area, read(`${locale}/${area}.json`)]);
    assert.deepEqual(read(`${locale}/index.json`), Object.fromEntries(areas));
  });
}
