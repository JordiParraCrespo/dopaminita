import { expect, it } from 'vitest';
import { spokenLocale } from '../infrastructure/spoken-locale.util';

it.each([
  ['es', 'es'],
  ['es-ES,es;q=0.9,en;q=0.8', 'es'],
  ['ES-mx', 'es'],
  // The first we write in, and not the first there is.
  ['ca-ES,ca;q=0.9, es;q=0.8,en;q=0.7', 'es'],
  ['en-GB', 'en'],
])('reads %s as %s', (header, locale) => {
  expect(spokenLocale(header)).toBe(locale);
});

it.each(['fr-FR,fr;q=0.9', '*', '', ';;,,-', undefined, null])('knows nothing of %s', (header) => {
  expect(spokenLocale(header)).toBeUndefined();
});
