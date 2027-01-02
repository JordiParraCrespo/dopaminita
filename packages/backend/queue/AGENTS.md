# @dopaminita/backend-queue — Agent Instructions

BullMQ job queues for the NestJS API.

> Read the root [`CLAUDE.md`](../../../CLAUDE.md) and
> [`.agents/rules/backend-packages.md`](../../../.agents/rules/backend-packages.md).

## Layout

```
src/
├── queue.module.ts       # NestJS module (register queues)
├── once.ts               # once(): a job that must not run twice
└── index.ts
```

## Conventions

- Queue names are defined centrally as `QUEUE_NAMES` in `@dopaminita/shared` — use
  them, don't hardcode strings.
- A job that must not run twice is added with `once(id)`, not with a `jobId`:
  the queues of `apps/api` delete a job as soon as it is over, and its id with
  it.
- Producers/consumers live in `apps/api` (`src/queue/`); this package provides
  the module wiring.
- Ships **CommonJS**.

## Commands

```bash
pnpm --filter @dopaminita/backend-queue build
pnpm --filter @dopaminita/backend-queue dev
```
