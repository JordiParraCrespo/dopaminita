# @dopaminita/backend-email

Pluggable transactional email for the API, written with
[React Email](https://react.email/). Swap drivers without touching call sites.

## What's inside

- `EmailService` — abstract contract: `send(kind, to, email)`, with the words of
  the email already finished (`EmailContent`).
- `ConsoleEmailService` — logs emails to stdout (local dev / tests).
- `EmailModule.register(drivers)` — builds the driver `email.provider` names,
  out of the map the app passes, and binds it to `EmailService`.
- `renderEmail` — those words as HTML and as text, for a driver that delivers
  them.

Follows the **pluggable service** pattern: abstract class → concrete
implementations → factory in the module. The HTML is made at send time.

## Usage

```ts
import { ConsoleEmailService, EmailModule, EmailService } from '@dopaminita/backend-email';

EmailModule.register({ console: ConsoleEmailService });

// inject the abstract service; the module wires the concrete driver
constructor(private readonly email: EmailService) {}
```

## Scripts

```bash
pnpm build   # tsc -> dist
pnpm dev     # tsc --watch
```

## Consumed by

`apps/api`.
