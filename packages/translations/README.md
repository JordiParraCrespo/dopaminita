# @dopaminita/translations

Every word the product says, in English and Spanish, one file per area.

```
en/{area}.json     English, the language the others follow
es/{area}.json     Spanish, with the same keys
{locale}/index.json   all areas in one, written by `assemble`
landing.json       the landing page's, which no app loads
namespaces.json    the areas that go into index.json
```

| Import | What it loads | Who |
| --- | --- | --- |
| `@dopaminita/translations` | every language at once | the API, for emails and notifications |
| `@dopaminita/translations/locales` | the list of languages and the types, no words | everybody |
| `@dopaminita/translations/lazy` | one language, when it is needed | the web app and the extension |
| `@dopaminita/translations/{locale}/landing.json` | the landing's words | `apps/landing`, while it is built |

The iPhone app has no JavaScript: `apps/ios/scripts/resources.mjs` copies the
words its Swift asks for into the app.

## Adding words

1. Write them in **every** language, in `{locale}/{area}.json`.
2. `pnpm --filter @dopaminita/translations assemble`
3. `node apps/ios/scripts/resources.mjs`, when the iPhone says them too.

`pnpm --filter @dopaminita/translations test` says what a language misses.

## Adding a language

A directory, its entry in `locales.ts` and its line in `lazy.ts`, written out
in full because a bundler cannot split an `import()` with a computed path.
