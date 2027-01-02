# @dopaminita/backend-email — Agent Instructions

Pluggable email: the email port, the module that binds it, the console driver
and the React Email template.

> Read the root [`CLAUDE.md`](../../../CLAUDE.md) and
> [`.agents/rules/backend-packages.md`](../../../.agents/rules/backend-packages.md)
> (see the email-template setup notes there).

## Layout

```
src/
├── email.module.ts            # NestJS module: binds the port to the configured driver
├── email.service.ts           # abstract EmailService (the port)
├── console-email.service.ts   # dev: logs to console
├── render.ts                  # React Email -> HTML, and the same words as text
├── templates/letter.tsx       # the one template
└── index.ts
```

## Conventions

- **Pluggable service pattern**: abstract `EmailService` → concrete
  implementations (drivers) → chosen by the factory in `EmailModule`. The
  package ships the port and the console driver, and names no other: the app
  passes the drivers it runs on to `EmailModule.register({ console: … })`, and
  its config accepts exactly those names. A driver is a class whose
  constructor takes the `ConfigService`; do not branch inside callers.
- There is **one template**: every email is a picture, a bubble and at most one
  button, and `EmailContent` is all it takes. A new email is a name in
  `EMAIL_KINDS`, its words under `emails.*` in `packages/translations`, and a
  case in `apps/api/src/queue/email-job.mapper.ts`.
- `renderEmail` gives HTML and text, for the drivers that deliver them. Look at
  a change in a real inbox, or in a mail catcher such as Mailpit, in light and
  dark: an email program ignores much of what a browser draws.
- Ships **CommonJS**.

## Commands

```bash
pnpm --filter @dopaminita/backend-email build
pnpm --filter @dopaminita/backend-email dev
```
