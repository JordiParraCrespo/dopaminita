# @dopaminita/backend-queue

Background job processing for the API using [BullMQ](https://docs.bullmq.io/)
(`@nestjs/bullmq`).

## What's inside

- `QueueModule` — registers BullMQ with Redis connection config from
  `@nestjs/config`. Queue names come from `QUEUE_NAMES` in `@dopaminita/shared`.
- `once(id)` — the options of a job that must not run twice. It holds for an
  hour, whether or not the first one is still there.

## Usage

```ts
// module
import { QueueModule } from "@dopaminita/backend-queue";

// a producer that may add the same job twice
import { once } from "@dopaminita/backend-queue";
await queue.add("invitation", data, once(`invitation-${invitationId}`));
```

## Scripts

```bash
pnpm build   # tsc -> dist
pnpm dev     # tsc --watch
```

## Consumed by

`apps/api`.
