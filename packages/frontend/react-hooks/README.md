# @dopaminita/react-hooks

Generic React hooks: no DOM, no product, no query. The one copy that the design
system, the kit and the apps import.

| Hook | What it is |
| --- | --- |
| `useNow(intervalMs)` | The time as an input that ticks. Called once above a list; rows take `now` as a prop. |

Exported from source: the bundler of each app compiles it. It depends on React
alone, and `pnpm --filter @dopaminita/react-hooks arch` holds that.

```bash
pnpm --filter @dopaminita/react-hooks test
pnpm --filter @dopaminita/react-hooks typecheck
pnpm --filter @dopaminita/react-hooks arch
```
