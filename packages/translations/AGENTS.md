# @dopaminita/translations — Agent Instructions

[`README.md`](README.md) says what is in here and how to add words.

> Read the root [`CLAUDE.md`](../../CLAUDE.md) first.

- Copy goes here and never inline in an app. Call sites keep `t('auth.login')`.
- A browser imports `/locales` and `/lazy`, never the root: the root puts every
  language in the first file a reader downloads.
- The same words are read in Chrome, in the extension and on the iPhone, so a
  key says what is meant and not where it is shown.
- `validation.*` are the messages of a form: `createZodErrorMap` in
  `@dopaminita/frontend/validation` turns a Zod issue into one of them. See
  [`.agents/rules/forms.md`](../../.agents/rules/forms.md).
- `errors.byCode.*` has one message for each code the API can answer with.
- Use `{{min}}` and `{{max}}` for a limit, not `{{count}}`: i18next reads
  `count` as a plural and looks for `_one` and `_other`.
- Write to the reader, in short sentences. Dopaminita speaks in the first
  person, and never knows if the owner is a he or a she.
